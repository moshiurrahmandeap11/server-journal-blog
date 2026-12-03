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

