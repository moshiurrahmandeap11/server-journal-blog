import { Role } from "@prisma/client";
import status from "http-status";
import AppError from "../../errorHelpers/AppError";
import { prisma } from "../../lib/prisma";
import { computeUserPermissions, DEFAULT_ROLES, PERMISSIONS } from "./rbac.constants";
import { ICreateRolePayload, IUpdateRolePayload } from "./rbac.validation";

const toSlug = (value: string) =>
    value
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "")
        .slice(0, 50);

const roleInclude = {
    _count: {
        select: {
            users: true,
        },
    },
} as const;

let seedPromise: Promise<void> | null = null;

const seedDefaultRolesIfEmpty = async () => {
    if (seedPromise) {
        return seedPromise;
    }

    seedPromise = (async () => {
        const count = await prisma.customRole.count();
        if (count > 0) return;

        for (const role of DEFAULT_ROLES) {
            await prisma.customRole.upsert({
                where: { slug: role.slug },
                update: {},
                create: {
                    slug: role.slug,
                    name: role.name,
                    description: role.description,
                    permissions: [...role.permissions],
                    isSystem: role.isSystem,
                },
            });
        }
    })().finally(() => {
        seedPromise = null;
    });

    return seedPromise;
};

const getPermissions = () => PERMISSIONS;

const getRoles = async () => {
    await seedDefaultRolesIfEmpty();

    return prisma.customRole.findMany({
        orderBy: [{ createdAt: "asc" }],
        include: roleInclude,
    });
};

const createRole = async (payload: ICreateRolePayload) => {
    const slug = payload.slug ? toSlug(payload.slug) : toSlug(payload.name);
    if (!slug || slug.length < 2) {
        throw new AppError(status.BAD_REQUEST, "A valid role slug could not be derived from the name");
    }

    const existing = await prisma.customRole.findUnique({ where: { slug } });
    if (existing) {
        throw new AppError(status.CONFLICT, `A role with slug "${slug}" already exists`);
    }

    const permissions = Array.from(new Set(payload.permissions ?? []));

    return prisma.customRole.create({
        data: {
            slug,
            name: payload.name.trim(),
            description: payload.description ? payload.description.trim() : null,
            permissions,
            isSystem: false,
        },
        include: roleInclude,
    });
};

const updateRole = async (id: string, payload: IUpdateRolePayload) => {
    const existing = await prisma.customRole.findUnique({ where: { id } });
    if (!existing) {
        throw new AppError(status.NOT_FOUND, "Role not found");
    }

    let nextSlug: string | undefined;
    if (payload.slug !== undefined) {
        nextSlug = toSlug(payload.slug);
        if (!nextSlug || nextSlug.length < 2) {
            throw new AppError(status.BAD_REQUEST, "Invalid role slug");
        }
        if (nextSlug !== existing.slug) {
            const conflict = await prisma.customRole.findUnique({ where: { slug: nextSlug } });
            if (conflict) {
                throw new AppError(status.CONFLICT, `A role with slug "${nextSlug}" already exists`);
            }
        }
    }

    return prisma.customRole.update({
        where: { id },
        data: {
            ...(payload.name !== undefined ? { name: payload.name.trim() } : {}),
            ...(nextSlug !== undefined ? { slug: nextSlug } : {}),
            ...(payload.description !== undefined
                ? { description: payload.description ? payload.description.trim() : null }
                : {}),
            ...(payload.permissions !== undefined
                ? { permissions: Array.from(new Set(payload.permissions)) }
                : {}),
        },
        include: roleInclude,
    });
};

const deleteRole = async (id: string) => {
    const existing = await prisma.customRole.findUnique({ where: { id } });
    if (!existing) {
        throw new AppError(status.NOT_FOUND, "Role not found");
    }

    if (existing.isSystem) {
        throw new AppError(status.BAD_REQUEST, "System roles cannot be deleted");
    }

    await prisma.customRole.delete({ where: { id } });

    return { id };
};

const getUsers = async (search?: string) => {
    const trimmed = search?.trim();

    const users = await prisma.user.findMany({
        where: {
            isDeleted: false,
            ...(trimmed
                ? {
                      OR: [
                          { name: { contains: trimmed, mode: "insensitive" } },
                          { username: { contains: trimmed, mode: "insensitive" } },
                          { email: { contains: trimmed, mode: "insensitive" } },
                      ],
                  }
                : {}),
        },
        orderBy: [{ role: "asc" }, { createdAt: "desc" }],
        select: {
            id: true,
            name: true,
            username: true,
            email: true,
            role: true,
            status: true,
            avatar: true,
            customRoleId: true,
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
        },
    });

    return users.map((user) => {
        const permissions = computeUserPermissions(user.role, user.customRole);
        return {
            ...user,
            customRole: user.customRole ?? null,
            permissions,
            canAccessAdmin: user.role === Role.admin || permissions.length > 0,
        };
    });
};

const assignUserRole = async (
    targetUserId: string,
    customRoleId: string | null,
    requesterRole: Role
) => {
    const targetUser = await prisma.user.findUnique({
        where: { id: targetUserId },
        select: { id: true, role: true, isDeleted: true },
    });

    if (!targetUser || targetUser.isDeleted) {
        throw new AppError(status.NOT_FOUND, "User not found");
    }

    if (targetUser.role === Role.admin && requesterRole !== Role.admin) {
        throw new AppError(status.FORBIDDEN, "Only super-admins can modify an admin user's role");
    }

    if (customRoleId !== null) {
        const role = await prisma.customRole.findUnique({ where: { id: customRoleId } });
        if (!role) {
            throw new AppError(status.NOT_FOUND, "Custom role not found");
        }
    }

    const updated = await prisma.user.update({
        where: { id: targetUserId },
        data: { customRoleId },
        select: {
            id: true,
            name: true,
            username: true,
            email: true,
            role: true,
            status: true,
            avatar: true,
            customRoleId: true,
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
        },
    });

    const permissions = computeUserPermissions(updated.role, updated.customRole);

    return {
        ...updated,
        customRole: updated.customRole ?? null,
        permissions,
        canAccessAdmin: updated.role === Role.admin || permissions.length > 0,
    };
};

export const rbacService = {
    seedDefaultRolesIfEmpty,
    getPermissions,
    getRoles,
    createRole,
    updateRole,
    deleteRole,
    getUsers,
    assignUserRole,
};
