import { CommentTargetType } from "@prisma/client";
import { z } from "zod";

const objectIdRegex = /^[a-f\d]{24}$/i;

const getCommentsQuery = z.object({
    targetType: z.nativeEnum(CommentTargetType),
    targetId: z.string().regex(objectIdRegex, "Invalid target ID"),
});

const createComment = z.object({
    targetType: z.nativeEnum(CommentTargetType),
    targetId: z.string().regex(objectIdRegex, "Invalid target ID"),
    parentId: z
        .string()
        .regex(objectIdRegex, "Invalid parent comment ID")
        .optional()
        .nullable(),
    content: z
        .string()
        .trim()
        .min(1, "Comment cannot be empty")
        .max(2000, "Comment is too long (max 2000 characters)"),
});

export type CreateCommentInput = z.infer<typeof createComment>;

export const commentValidation = {
    getCommentsQuery,
    createComment,
};
