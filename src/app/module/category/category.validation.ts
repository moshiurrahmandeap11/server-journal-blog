import { CategoryType } from "@prisma/client";
import { z } from "zod";

const createCategory = z.object({
    name: z.string().trim().min(2, "Category name is required").max(60),
    nameRu: z.string().trim().max(60).optional(),
    slug: z
        .string()
        .trim()
        .min(2)
        .max(60)
        .regex(/^[A-Za-z0-9_-]+$/, "Slug can only contain letters, numbers, underscores, and hyphens")
        .optional(),
    type: z.nativeEnum(CategoryType).default(CategoryType.SPORT),
    order: z.coerce.number().int().min(0).max(999).optional(),
});

const updateCategory = z.object({
    name: z.string().trim().min(2, "Category name is required").max(60).optional(),
    nameRu: z.string().trim().max(60).optional(),
    order: z.coerce.number().int().min(0).max(999).optional(),
});

export const categoryValidation = {
    createCategory,
    updateCategory,
};
