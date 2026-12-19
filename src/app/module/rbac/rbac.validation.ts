import { z } from "zod";
import { PERMISSION_KEY_SET } from "./rbac.constants";

const permissionKeySchema = z
    .string()
    .trim()
    .refine((value) => PERMISSION_KEY_SET.has(value), {
        message: "Invalid permission key",
    });

const slugSchema = z
    .string()
    .trim()
    .toLowerCase()
    .min(2, "Slug must be at least 2 characters")
    .max(50, "Slug must be at most 50 characters")
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Slug may only contain lowercase letters, numbers, and hyphens");

const createRole = z.object({
    name: z.string().trim().min(2, "Role name is required").max(80),
    slug: slugSchema.optional(),
    description: z.string().trim().max(300).optional().nullable(),
    permissions: z.array(permissionKeySchema).default([]),
});

const updateRole = z
    .object({
        name: z.string().trim().min(2, "Role name must be at least 2 characters").max(80).optional(),
        slug: slugSchema.optional(),
        description: z.string().trim().max(300).optional().nullable(),
        permissions: z.array(permissionKeySchema).optional(),
    })
    .refine((data) => Object.keys(data).length > 0, {
        message: "At least one field must be provided to update the role",
    });

const assignUserRole = z.object({
    customRoleId: z.string().trim().min(1).nullable(),
});

export const rbacValidation = {
    createRole,
    updateRole,
    assignUserRole,
};

export type ICreateRolePayload = z.infer<typeof createRole>;
export type IUpdateRolePayload = z.infer<typeof updateRole>;
export type IAssignUserRolePayload = z.infer<typeof assignUserRole>;
