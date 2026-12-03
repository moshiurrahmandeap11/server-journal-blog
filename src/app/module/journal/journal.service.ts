import { ArticleCategory, SportType, VideoSourceType } from "@prisma/client";
import status from "http-status";
import AppError from "../../errorHelpers/AppError";
import { prisma } from "../../lib/prisma";
import { cloudinaryUtils } from "../../utils/cloudinary";
import { translateService } from "../translate/translate.service";

const slugify = (text: string) =>
    text
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "")
        .slice(0, 70) || `dispatch-${Date.now()}`;

const getArticles = async (filters?: { sport?: SportType; category?: ArticleCategory }) => {
    return prisma.article.findMany({
        where: {
            published: true,
            ...(filters?.sport ? { sport: filters.sport } : {}),
            ...(filters?.category ? { category: filters.category } : {}),
        },
        orderBy: [{ featured: "desc" }, { publishedAt: "desc" }],
        include: {
            author: {
                select: { id: true, name: true, username: true, avatar: true },
            },
        },
    });
};

const getArticleBySlug = async (slug: string) => {
    const article = await prisma.article.findUnique({
        where: { slug },
        include: {
            author: {
                select: { id: true, name: true, username: true, avatar: true },
            },
        },
    });

    if (!article) {
        throw new AppError(status.NOT_FOUND, "Article not found");
    }

    return article;
};

const createArticle = async (
    authorId: string,
    payload: {
        title: string;
        titleRu?: string;
        summary: string;
        summaryRu?: string;
        content: string;
        contentRu?: string;
        sport: SportType;
        category: ArticleCategory;
        readMinutes: number;
        dateline: string;
        featured: boolean;
    },
    coverFile?: Express.Multer.File,
    extraFiles: Express.Multer.File[] = []
) => {
    let baseSlug = slugify(payload.title);
    const existingSlug = await prisma.article.findUnique({ where: { slug: baseSlug } });
    if (existingSlug) {
        baseSlug = `${baseSlug}-${Date.now().toString().slice(-4)}`;
    }

    let coverImage: string | null = null;
    let coverPublicId: string | null = null;

    if (coverFile) {
        const uploaded = await cloudinaryUtils.uploadBufferToCloudinary(
            coverFile.buffer,
            "articles",
            "image"
        );
        coverImage = uploaded.secure_url;
        coverPublicId = uploaded.public_id;
    }

