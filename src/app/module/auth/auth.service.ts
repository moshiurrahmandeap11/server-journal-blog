import { Role, UserStatus } from "@prisma/client";
import status from "http-status";
import { env } from "../../config/env";
import AppError from "../../errorHelpers/AppError";
import { prisma } from "../../lib/prisma";
import { bcryptUtils } from "../../utils/bcrypt";
import { cloudinaryUtils } from "../../utils/cloudinary";
import { jwtUtils } from "../../utils/jwt";
import { tokenUtils } from "../../utils/token";
import {
    IAuthMeta,
    IChangePasswordPayload,
    ILoginPayload,
    IRegisterPayload,
    ISafeUser,
} from "./auth.interface";
import { acquireRefreshLock, getRotatedToken, storeRotatedToken } from "./auth.utils";
import { computeUserPermissions } from "../rbac/rbac.constants";
import { IRequestUserCustomRole } from "../../interfaces/requestUser.interface";

const userSafeSelect = {
    id: true,
    name: true,
    username: true,
    email: true,
    role: true,
    status: true,
    avatar: true,
    bio: true,
    customRole: {
        select: {
            id: true,
            slug: true,
            name: true,
            permissions: true,
        },
    },
    createdAt: true,
    updatedAt: true,
} as const;

type SelectedSafeUser = {
    id: string;
    name: string;
    username: string;
    email: string;
    role: Role;
    status: UserStatus;
    avatar: string | null;
    bio: string | null;
    customRole: IRequestUserCustomRole | null;
    createdAt: Date;
    updatedAt: Date;
};

const formatSafeUser = (user: SelectedSafeUser): ISafeUser => {
    const customRole = user.customRole ?? null;
    const permissions = computeUserPermissions(user.role, customRole);

    return {
        id: user.id,
        name: user.name,
        username: user.username,
        email: user.email,
        role: user.role,
        status: user.status,
        avatar: user.avatar,
        bio: user.bio,
        customRole,
        permissions,
        canAccessAdmin: user.role === Role.admin || permissions.length > 0,
        createdAt: user.createdAt,
        updatedAt: user.updatedAt,
    };
};

const buildTokenPayload = (user: ISafeUser) => ({
    userId: user.id,
    username: user.username,
    email: user.email,
    name: user.name,
    role: user.role,
});

const activeSessionFilter = {
    revokedAt: null,
};

const createSessionTokens = async (user: ISafeUser, meta?: IAuthMeta) => {
    const jwtPayload = buildTokenPayload(user);
    const accessToken = tokenUtils.getAccessToken(jwtPayload);
    const refreshToken = tokenUtils.getRefreshToken(jwtPayload);
    const refreshTokenHash = tokenUtils.hashToken(refreshToken);

    await prisma.session.create({
        data: {
            userId: user.id,
            refreshToken: refreshTokenHash,
            ipAddress: meta?.ipAddress,
            userAgent: meta?.userAgent,
            expiresAt: tokenUtils.getExpiresAtFromDuration(env.REFRESH_TOKEN_EXPIRES_IN),
            revokedAt: null,
            lastUsedAt: new Date(),
        },
    });

    return { accessToken, refreshToken };
};

const registerUser = async (payload: IRegisterPayload, meta?: IAuthMeta) => {
    const normalizedEmail = payload.email.trim().toLowerCase();
    const normalizedUsername = payload.username.trim().toLowerCase();

    const existingUser = await prisma.user.findFirst({
        where: {
            OR: [{ email: normalizedEmail }, { username: normalizedUsername }],
        },
        select: { email: true, username: true },
    });

    if (existingUser) {
        if (existingUser.email === normalizedEmail) {
            throw new AppError(status.CONFLICT, "An account with this email already exists");
        }
        throw new AppError(status.CONFLICT, "This username is already taken");
    }

    const hashedPassword = await bcryptUtils.hash(payload.password);

    const user = await prisma.user.create({
        data: {
            name: payload.name.trim(),
            username: normalizedUsername,
            email: normalizedEmail,
            password: hashedPassword,
            role: Role.user,
            bio: payload.bio,
            avatar: payload.avatar,
        },
        select: userSafeSelect,
    });

    const safeUser = formatSafeUser(user);

    const { accessToken, refreshToken } = await createSessionTokens(safeUser, meta);

    return {
        user: safeUser,
        accessToken,
        refreshToken,
    };
};

const loginUser = async (payload: ILoginPayload, meta?: IAuthMeta) => {
    const rawIdentifier = (payload.identifier || payload.email || payload.username || "").trim().toLowerCase();

    const user = await prisma.user.findFirst({
        where: {
            OR: [{ email: rawIdentifier }, { username: rawIdentifier }],
        },
        include: {
            customRole: {
                select: {
                    id: true,
                    slug: true,
                    name: true,
                    permissions: true,
                },
            },
        },
    });

    if (!user || user.isDeleted || user.status !== UserStatus.ACTIVE) {
        throw new AppError(status.UNAUTHORIZED, "Invalid credentials");
    }

    const isPasswordValid = await bcryptUtils.compare(payload.password, user.password);
    if (!isPasswordValid) {
        throw new AppError(status.UNAUTHORIZED, "Invalid credentials");
    }

    const safeUser = formatSafeUser(user);

    const { accessToken, refreshToken } = await createSessionTokens(safeUser, meta);

    return {
        user: safeUser,
        accessToken,
        refreshToken,
    };
};

const getMe = async (userId: string) => {
    const user = await prisma.user.findUnique({
        where: { id: userId },
        select: userSafeSelect,
    });

    if (!user) {
        throw new AppError(status.NOT_FOUND, "User not found");
    }

    return formatSafeUser(user);
};

const refreshUserToken = async (refreshToken: string) => {
    const refreshTokenHash = tokenUtils.hashToken(refreshToken);

    const existingRotation = getRotatedToken(refreshTokenHash);
    if (existingRotation) {
        return existingRotation;
    }

    const release = await acquireRefreshLock(refreshTokenHash);

    try {
        const lockedRotation = getRotatedToken(refreshTokenHash);
        if (lockedRotation) {
            return lockedRotation;
        }

        const verified = jwtUtils.verifyToken(refreshToken, env.REFRESH_TOKEN_SECRET);
        if (!verified.success || !verified.data) {
            throw new AppError(status.UNAUTHORIZED, "Invalid or expired refresh token");
        }

        const { userId } = verified.data as { userId: string };

        const session = await prisma.session.findUnique({
            where: { refreshToken: refreshTokenHash },
        });

        // Reuse detection: valid JWT but no matching session -> revoke all active sessions for this user
        if (!session) {
            await prisma.session.updateMany({
                where: { userId, ...activeSessionFilter },
                data: { revokedAt: new Date() },
            });
            throw new AppError(status.UNAUTHORIZED, "Session invalidated. Please log in again.");
        }

        if (session.revokedAt) {
            throw new AppError(status.UNAUTHORIZED, "Session has been revoked. Please log in again.");
        }

        if (session.expiresAt < new Date()) {
            throw new AppError(status.UNAUTHORIZED, "Session has expired. Please log in again.");
        }

        const user = await prisma.user.findUnique({
            where: { id: userId },
            include: {
                customRole: {
                    select: {
                        id: true,
                        slug: true,
                        name: true,
                        permissions: true,
                    },
                },
            },
        });

        if (!user || user.isDeleted || user.status !== UserStatus.ACTIVE) {
            throw new AppError(status.UNAUTHORIZED, "User account is inactive or deleted");
        }

        const safeUser = formatSafeUser(user);

        const jwtPayload = buildTokenPayload(safeUser);
        const newAccessToken = tokenUtils.getAccessToken(jwtPayload);
        const newRefreshToken = tokenUtils.getRefreshToken(jwtPayload);
        const newRefreshTokenHash = tokenUtils.hashToken(newRefreshToken);

        await prisma.$transaction(async (tx) => {
            await tx.session.delete({
                where: { id: session.id },
            });

            await tx.session.create({
                data: {
                    userId: user.id,
                    refreshToken: newRefreshTokenHash,
                    ipAddress: session.ipAddress,
                    userAgent: session.userAgent,
                    expiresAt: tokenUtils.getExpiresAtFromDuration(env.REFRESH_TOKEN_EXPIRES_IN),
                    revokedAt: null,
                    lastUsedAt: new Date(),
                },
            });
        });

        storeRotatedToken(refreshTokenHash, newAccessToken, newRefreshToken, safeUser);

        return {
            user: safeUser,
            accessToken: newAccessToken,
            refreshToken: newRefreshToken,
        };
    } finally {
        release();
    }
};

const logoutUser = async (refreshToken?: string) => {
    if (refreshToken) {
        const refreshTokenHash = tokenUtils.hashToken(refreshToken);
        await prisma.session.updateMany({
            where: { refreshToken: refreshTokenHash, ...activeSessionFilter },
            data: { revokedAt: new Date() },
        });
    }

    return { message: "Logged out successfully" };
};

const getMySessions = async (userId: string) => {
    return prisma.session.findMany({
        where: {
            userId,
            ...activeSessionFilter,
            expiresAt: { gt: new Date() },
        },
        orderBy: { createdAt: "desc" },
        select: {
            id: true,
            ipAddress: true,
            userAgent: true,
            lastUsedAt: true,
            expiresAt: true,
            createdAt: true,
        },
    });
};

const changePassword = async (userId: string, payload: IChangePasswordPayload) => {
    const user = await prisma.user.findUnique({ where: { id: userId } });

    if (!user || user.isDeleted || user.status !== UserStatus.ACTIVE) {
        throw new AppError(status.UNAUTHORIZED, "User not found or inactive");
    }

    const isMatch = await bcryptUtils.compare(payload.currentPassword, user.password);
    if (!isMatch) {
        throw new AppError(status.BAD_REQUEST, "Current password is incorrect");
    }

    const hashedPassword = await bcryptUtils.hash(payload.newPassword);

    await prisma.$transaction(async (tx) => {
        await tx.user.update({
            where: { id: userId },
            data: { password: hashedPassword },
        });

        await tx.session.updateMany({
            where: { userId, ...activeSessionFilter },
            data: { revokedAt: new Date() },
        });
    });

    return { message: "Password changed successfully. Please log in again." };
};

const updateAvatar = async (userId: string, file?: Express.Multer.File) => {
    if (!file) {
        throw new AppError(status.BAD_REQUEST, "Profile image file is required");
    }

    const existing = await prisma.user.findUnique({
        where: { id: userId },
        select: { id: true, avatar: true, isDeleted: true, status: true },
    });

    if (!existing || existing.isDeleted || existing.status !== UserStatus.ACTIVE) {
        throw new AppError(status.UNAUTHORIZED, "User not found or inactive");
    }

    const uploaded = await cloudinaryUtils.uploadBufferToCloudinary(
        file.buffer,
        "avatars",
        "image",
        { mimetype: file.mimetype }
    );

    const updatedUser = await prisma.user.update({
        where: { id: userId },
        data: {
            avatar: uploaded.secure_url,
        },
        select: userSafeSelect,
    });

    const oldPublicId = existing.avatar
        ? cloudinaryUtils.extractPublicIdFromUrl(existing.avatar)
        : null;
    if (oldPublicId && oldPublicId !== uploaded.public_id) {
        await cloudinaryUtils.deleteFromCloudinary(oldPublicId, "image").catch(() => undefined);
    }

    return formatSafeUser(updatedUser);
};

const removeAvatar = async (userId: string) => {
    const existing = await prisma.user.findUnique({
        where: { id: userId },
        select: { id: true, avatar: true, isDeleted: true, status: true },
    });

    if (!existing || existing.isDeleted || existing.status !== UserStatus.ACTIVE) {
        throw new AppError(status.UNAUTHORIZED, "User not found or inactive");
    }

    const updatedUser = await prisma.user.update({
        where: { id: userId },
        data: {
            avatar: null,
        },
        select: userSafeSelect,
    });

    const oldPublicId = existing.avatar
        ? cloudinaryUtils.extractPublicIdFromUrl(existing.avatar)
        : null;
    if (oldPublicId) {
        await cloudinaryUtils.deleteFromCloudinary(oldPublicId, "image").catch(() => undefined);
    }

    return formatSafeUser(updatedUser);
};

export const authService = {
    registerUser,
    loginUser,
    getMe,
    refreshUserToken,
    logoutUser,
    getMySessions,
    changePassword,
    updateAvatar,
    removeAvatar,
};
