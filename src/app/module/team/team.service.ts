import { Role, TeamApplicationStatus } from "@prisma/client";
import status from "http-status";
import { cloudinary } from "../../config/cloudinary";
import AppError from "../../errorHelpers/AppError";
import { prisma } from "../../lib/prisma";
import { cloudinaryUtils } from "../../utils/cloudinary";

const DEFAULT_TEAM_MEMBERS = [
    {
        name: "Mustan Shirul",
        nameRu: "Мустан Ширул",
        role: "Founder & Editor-in-Chief",
        roleRu: "Основатель и главный редактор",
        imageUrl:
            "https://res.cloudinary.com/ddolcsrkj/image/upload/v1797071759/journal_blog/photos/blgaujnzy8qsdaxazgx5.webp",
        order: 0,
    },
    {
        name: "Polina Petrova",
        nameRu: "Полина Петрова",
        role: "Sports Editor",
        roleRu: "Спортивный редактор",
        imageUrl:
            "https://res.cloudinary.com/ddolcsrkj/image/upload/v1797072150/journal_blog/photos/ema1hmnz4dsbl9forkhm.webp",
        order: 1,
    },
    {
        name: "Ivan Kuznetsov",
        nameRu: "Иван Кузнецов",
        role: "Photographer",
        roleRu: "Фотограф",
        imageUrl:
            "https://res.cloudinary.com/ddolcsrkj/image/upload/v1797072070/journal_blog/photos/rhipcefku1spzt25m31c.webp",
        order: 2,
    },
    {
        name: "Daniil Morozov",
        nameRu: "Даниил Морозов",
        role: "Video Producer",
        roleRu: "Видеопродюсер",
        imageUrl:
            "https://res.cloudinary.com/ddolcsrkj/image/upload/v1797072021/journal_blog/photos/bkfmsguwg723fovi2ffj.webp",
        order: 3,
    },
    {
        name: "Amina Rahman",
        nameRu: "Амина Рахман",
        role: "Culture Editor",
        roleRu: "Редактор культуры",
        imageUrl:
            "https://res.cloudinary.com/ddolcsrkj/image/upload/v1797072113/journal_blog/photos/ja2xpkpwhcfudunoyuzr.webp",
        order: 4,
    },
];

let memberSeedPromise: Promise<void> | null = null;

const ensureDefaultTeamMembers = async () => {
    const count = await prisma.teamMember.count();
    if (count > 0) return;

    if (!memberSeedPromise) {
        memberSeedPromise = (async () => {
            try {
                await prisma.teamMember.createMany({ data: DEFAULT_TEAM_MEMBERS });
            } finally {
                memberSeedPromise = null;
            }
        })();
    }

    await memberSeedPromise;
};

const getTeamMembers = async () => {
    await ensureDefaultTeamMembers();
    return prisma.teamMember.findMany({
        orderBy: [{ order: "asc" }, { createdAt: "asc" }],
    });
};

const createTeamMember = async (
    payload: {
        name: string;
        nameRu?: string;
        role: string;
        roleRu?: string;
        order?: number;
    },
    file?: Express.Multer.File
) => {
    if (!file) {
        throw new AppError(status.BAD_REQUEST, "Member portrait image is required");
    }

    let order = payload.order;
    if (order === undefined) {
        const maxOrder = await prisma.teamMember.aggregate({ _max: { order: true } });
        order = (maxOrder._max.order ?? -1) + 1;
    }

    const uploaded = await cloudinaryUtils.uploadBufferToCloudinary(
        file.buffer,
        "team/members",
        "image",
        { mimetype: file.mimetype }
    );

    return prisma.teamMember.create({
        data: {
            name: payload.name,
            nameRu: payload.nameRu || undefined,
            role: payload.role,
            roleRu: payload.roleRu || undefined,
            imageUrl: uploaded.secure_url,
            publicId: uploaded.public_id,
            order,
        },
    });
};

const deleteTeamMember = async (id: string) => {
    const existing = await prisma.teamMember.findUnique({ where: { id } });
    if (!existing) {
        throw new AppError(status.NOT_FOUND, "Team member not found");
    }

    await prisma.teamMember.delete({ where: { id } });

    if (existing.publicId) {
        await cloudinaryUtils
            .deleteFromCloudinary(existing.publicId, "image")
            .catch(() => undefined);
    }

    return { id };
};

const hasPdfMagicHeader = (buffer: Buffer): boolean => {
    if (buffer.length < 5) return false;
    return buffer.subarray(0, 5).toString("ascii") === "%PDF-";
};

const applyForTeam = async (userId: string, file?: Express.Multer.File) => {
    if (!file) {
        throw new AppError(status.BAD_REQUEST, "CV PDF file is required");
    }

    if (!hasPdfMagicHeader(file.buffer)) {
        throw new AppError(status.BAD_REQUEST, "Invalid PDF file");
    }

    const safePublicId = `cv_${userId}_${Date.now()}.pdf`;
    const uploaded = await cloudinaryUtils.uploadBufferToCloudinary(
        file.buffer,
        "team/cv",
        "raw",
        { publicId: safePublicId }
    );

    return prisma.teamApplication.create({
        data: {
            userId,
            cvUrl: uploaded.secure_url,
            cvPublicId: uploaded.public_id,
            cvFileName: file.originalname || "cv.pdf",
            status: TeamApplicationStatus.PENDING,
        },
        include: {
            user: {
                select: {
                    id: true,
                    name: true,
                    username: true,
                    email: true,
                    avatar: true,
                },
            },
        },
    });
};

const getMyApplications = async (userId: string) => {
    return prisma.teamApplication.findMany({
        where: { userId },
        orderBy: { createdAt: "desc" },
    });
};

const getApplications = async (statusFilter?: TeamApplicationStatus) => {
    return prisma.teamApplication.findMany({
        where: statusFilter ? { status: statusFilter } : undefined,
        orderBy: { createdAt: "desc" },
        include: {
            user: {
                select: {
                    id: true,
                    name: true,
                    username: true,
                    email: true,
                    avatar: true,
                },
            },
        },
    });
};

const updateApplicationStatus = async (
    id: string,
    payload: { status: TeamApplicationStatus; adminNote?: string }
) => {
    const existing = await prisma.teamApplication.findUnique({ where: { id } });
    if (!existing) {
        throw new AppError(status.NOT_FOUND, "Application not found");
    }

    return prisma.teamApplication.update({
        where: { id },
        data: {
            status: payload.status,
            ...(payload.adminNote !== undefined ? { adminNote: payload.adminNote || null } : {}),
            reviewedAt:
                payload.status === TeamApplicationStatus.PENDING ? null : new Date(),
        },
        include: {
            user: {
                select: {
                    id: true,
                    name: true,
                    username: true,
                    email: true,
                    avatar: true,
                },
            },
        },
    });
};

const deleteApplication = async (id: string) => {
    const existing = await prisma.teamApplication.findUnique({ where: { id } });
    if (!existing) {
        throw new AppError(status.NOT_FOUND, "Application not found");
    }

    await prisma.teamApplication.delete({ where: { id } });

    if (existing.cvPublicId) {
        await cloudinaryUtils
            .deleteFromCloudinary(existing.cvPublicId, "raw")
            .catch(() => undefined);
    }

    return { id };
};

const getApplicationCv = async (
    id: string,
    requesterId: string,
    requesterRole: Role,
    requesterPermissions: string[] = []
) => {
    const existing = await prisma.teamApplication.findUnique({ where: { id } });
    if (!existing) {
        throw new AppError(status.NOT_FOUND, "Application not found");
    }

    const canManageApplications =
        requesterRole === Role.admin ||
        requesterPermissions.includes("applications.manage");

    if (!canManageApplications && existing.userId !== requesterId) {
        throw new AppError(status.FORBIDDEN, "You are not allowed to access this CV");
    }

    const signedUrl = cloudinary.utils.private_download_url(existing.cvPublicId, "", {
        resource_type: "raw",
        type: "upload",
        expires_at: Math.floor(Date.now() / 1000) + 300,
    });

    const upstream = await fetch(signedUrl);
    if (!upstream.ok) {
        throw new AppError(
            status.BAD_GATEWAY,
            "Unable to retrieve CV document from storage"
        );
    }

    const arrayBuffer = await upstream.arrayBuffer();
    return {
        buffer: Buffer.from(arrayBuffer),
        fileName: existing.cvFileName || "cv.pdf",
    };
};

export const teamService = {
    getTeamMembers,
    createTeamMember,
    deleteTeamMember,
    applyForTeam,
    getMyApplications,
    getApplications,
    updateApplicationStatus,
    deleteApplication,
    getApplicationCv,
};
