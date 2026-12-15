import { TeamApplicationStatus } from "@prisma/client";
import { z } from "zod";

const updateApplicationStatus = z.object({
    status: z.nativeEnum(TeamApplicationStatus),
    adminNote: z.string().trim().max(500).optional(),
});

const createTeamMember = z.object({
    name: z.string().trim().min(2, "Name is required").max(80),
    nameRu: z.string().trim().max(80).optional(),
    role: z.string().trim().min(2, "Role is required").max(80),
    roleRu: z.string().trim().max(80).optional(),
    order: z.coerce.number().int().min(0).max(999).optional(),
});

export const teamValidation = {
    updateApplicationStatus,
    createTeamMember,
};
