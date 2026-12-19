import { Role, UserStatus } from "@prisma/client";
import { NextFunction, Request, Response } from "express";
import status from "http-status";
import { env } from "../config/env";
import AppError from "../errorHelpers/AppError";
import { IRequestUser } from "../interfaces/requestUser.interface";
import { prisma } from "../lib/prisma";
import { computeUserPermissions } from "../module/rbac/rbac.constants";
import { CookieUtils } from "../utils/cookie";
import { jwtUtils } from "../utils/jwt";

const resolveAuthenticatedUser = async (req: Request) => {
    const accessToken = CookieUtils.getCookie(req, "accessToken");

    if (!accessToken) {
        throw new AppError(status.UNAUTHORIZED, "Unauthorized access! Please log in.");
    }

    const verified = jwtUtils.verifyToken(accessToken, env.ACCESS_TOKEN_SECRET);

    if (!verified.success || !verified.data) {
        throw new AppError(status.UNAUTHORIZED, "Unauthorized access! Invalid or expired session.");
    }

    const tokenPayload = verified.data as IRequestUser;

    const user = await prisma.user.findUnique({
        where: { id: tokenPayload.userId },
        select: {
            id: true,
            username: true,
            email: true,
            name: true,
            role: true,
            status: true,
            isDeleted: true,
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
        throw new AppError(status.UNAUTHORIZED, "Unauthorized access! Account is not active.");
    }

    const permissions = computeUserPermissions(user.role, user.customRole);

    req.user = {
        userId: user.id,
        username: user.username,
        email: user.email,
        name: user.name,
        role: user.role,
        customRole: user.customRole ?? null,
        permissions,
    };

    return { user, permissions };
};

export const checkAuth = (...allowedRoles: Role[]) => {
    return async (req: Request, _res: Response, next: NextFunction) => {
        try {
            const { user } = await resolveAuthenticatedUser(req);

            if (allowedRoles.length > 0 && !allowedRoles.includes(user.role)) {
                throw new AppError(status.FORBIDDEN, "Forbidden! You do not have permission to access this resource.");
            }

            next();
        } catch (error) {
            next(error);
        }
    };
};

export const checkPermission = (...requiredPermissions: string[]) => {
    return async (req: Request, _res: Response, next: NextFunction) => {
        try {
            const { user, permissions } = await resolveAuthenticatedUser(req);

            if (user.role === Role.admin) {
                next();
                return;
            }

            if (requiredPermissions.length === 0) {
                next();
                return;
            }

            const hasPermission = requiredPermissions.some((permission) =>
                permissions.includes(permission)
            );

            if (!hasPermission) {
                throw new AppError(status.FORBIDDEN, "Forbidden! You do not have permission to access this resource.");
            }

            next();
        } catch (error) {
            next(error);
        }
    };
};
