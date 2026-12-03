import { CommentTargetType, Role } from "@prisma/client";
import status from "http-status";
import AppError from "../../errorHelpers/AppError";
import { prisma } from "../../lib/prisma";
import { CreateCommentInput } from "./comment.validation";

export interface CommentAuthorView {
    id: string;
    name: string;
    username: string;
    avatar: string | null;
    role: Role;
}

export interface CommentTreeNode {
    id: string;
    content: string;
    targetType: CommentTargetType;
    targetId: string;
    parentId: string | null;
    createdAt: Date;
    updatedAt: Date;
    author: CommentAuthorView;
    replies: CommentTreeNode[];
}

const AUTHOR_SELECT = {
    id: true,
    name: true,
    username: true,
    avatar: true,
    role: true,
} as const;

async function ensureTargetExists(targetType: CommentTargetType, targetId: string) {
    if (targetType === CommentTargetType.ARTICLE) {
        const exists = await prisma.article.findUnique({ where: { id: targetId }, select: { id: true } });
        if (!exists) throw new AppError(status.NOT_FOUND, "Article not found");
        return;
    }
    if (targetType === CommentTargetType.PHOTO) {
        const exists = await prisma.photoEssay.findUnique({ where: { id: targetId }, select: { id: true } });
        if (!exists) throw new AppError(status.NOT_FOUND, "Photo not found");
        return;
    }
    const exists = await prisma.videoDispatch.findUnique({ where: { id: targetId }, select: { id: true } });
    if (!exists) throw new AppError(status.NOT_FOUND, "Video not found");
}

function buildCommentTree(
    rows: Array<{
        id: string;
        content: string;
        targetType: CommentTargetType;
        targetId: string;
        parentId: string | null;
        createdAt: Date;
        updatedAt: Date;
        author: CommentAuthorView;
    }>
): CommentTreeNode[] {
    const map = new Map<string, CommentTreeNode>();
    const roots: CommentTreeNode[] = [];

    for (const row of rows) {
        map.set(row.id, { ...row, replies: [] });
    }

    for (const row of rows) {
        const node = map.get(row.id)!;
        if (row.parentId && map.has(row.parentId)) {
            map.get(row.parentId)!.replies.push(node);
        } else {
            roots.push(node);
        }
    }

    // Top-level comments newest-first; nested replies stay chronological (oldest-first).
    roots.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
    return roots;
}

const getComments = async (targetType: CommentTargetType, targetId: string) => {
    const rows = await prisma.comment.findMany({
        where: { targetType, targetId },
        orderBy: { createdAt: "asc" },
        select: {
            id: true,
            content: true,
            targetType: true,
            targetId: true,
            parentId: true,
            createdAt: true,
            updatedAt: true,
            author: { select: AUTHOR_SELECT },
        },
    });

    return {
        comments: buildCommentTree(rows),
        totalCount: rows.length,
    };
};

const createComment = async (authorId: string, payload: CreateCommentInput) => {
    await ensureTargetExists(payload.targetType, payload.targetId);

    if (payload.parentId) {
        const parent = await prisma.comment.findUnique({
            where: { id: payload.parentId },
            select: { id: true, targetType: true, targetId: true },
        });
        if (!parent) {
            throw new AppError(status.NOT_FOUND, "Parent comment not found");
        }
        if (parent.targetType !== payload.targetType || parent.targetId !== payload.targetId) {
            throw new AppError(status.BAD_REQUEST, "Parent comment belongs to a different item");
        }
    }

    const created = await prisma.comment.create({
        data: {
            content: payload.content,
            targetType: payload.targetType,
            targetId: payload.targetId,
            parentId: payload.parentId ?? null,
            authorId,
        },
        select: {
            id: true,
            content: true,
            targetType: true,
            targetId: true,
            parentId: true,
            createdAt: true,
            updatedAt: true,
            author: { select: AUTHOR_SELECT },
        },
    });

    return { ...created, replies: [] as CommentTreeNode[] };
};

const deleteComment = async (commentId: string, userId: string, userRole: Role) => {
    const target = await prisma.comment.findUnique({
        where: { id: commentId },
        select: { id: true, authorId: true, targetType: true, targetId: true },
    });

    if (!target) {
        throw new AppError(status.NOT_FOUND, "Comment not found");
    }

    if (target.authorId !== userId && userRole !== Role.admin) {
        throw new AppError(status.FORBIDDEN, "You can only delete your own comments");
    }

    // Collect full subtree inside this target so nested replies do not become orphaned on MongoDB.
    const siblings = await prisma.comment.findMany({
        where: { targetType: target.targetType, targetId: target.targetId },
        select: { id: true, parentId: true },
    });

    const idsToDelete = new Set<string>([commentId]);
    let added = true;
    while (added) {
        added = false;
        for (const item of siblings) {
            if (item.parentId && idsToDelete.has(item.parentId) && !idsToDelete.has(item.id)) {
                idsToDelete.add(item.id);
                added = true;
            }
        }
    }

    const idsArray = Array.from(idsToDelete);

    await prisma.comment.updateMany({
        where: { id: { in: idsArray } },
        data: { parentId: null },
    });

    await prisma.comment.deleteMany({
        where: { id: { in: idsArray } },
    });

    return { deletedIds: idsArray };
};

export const commentService = {
    getComments,
    createComment,
    deleteComment,
};
