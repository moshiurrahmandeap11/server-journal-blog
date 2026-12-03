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

    const uploadedExtras = extraFiles.length > 0
        ? await Promise.all(
            extraFiles.map((file) =>
                cloudinaryUtils.uploadBufferToCloudinary(file.buffer, "articles/gallery", "image")
            )
        )
        : [];

    const extraImages = uploadedExtras.map((item) => item.secure_url);
    const extraImagePublicIds = uploadedExtras.map((item) => item.public_id);

    return prisma.article.create({
        data: {
            ...payload,
            slug: baseSlug,
            coverImage,
            coverPublicId,
            extraImages,
            extraImagePublicIds,
            authorId,
        },
        include: {
            author: {
                select: { id: true, name: true, username: true, avatar: true },
            },
        },
    });
};

const deleteArticle = async (id: string) => {
    const existing = await prisma.article.findUnique({ where: { id } });
    if (!existing) {
        throw new AppError(status.NOT_FOUND, "Article not found");
    }

    await prisma.article.delete({ where: { id } });

    const publicId =
        existing.coverPublicId ||
        (existing.coverImage ? cloudinaryUtils.extractPublicIdFromUrl(existing.coverImage) : null);

    if (publicId) {
        await cloudinaryUtils.deleteFromCloudinary(publicId, "image").catch(() => undefined);
    }

    const extraPids =
        existing.extraImagePublicIds?.length > 0
            ? existing.extraImagePublicIds
            : (existing.extraImages ?? [])
                .map((url) => cloudinaryUtils.extractPublicIdFromUrl(url))
                .filter((pid): pid is string => Boolean(pid));

    if (extraPids.length > 0) {
        await Promise.all(
            extraPids.map((pid) =>
                cloudinaryUtils.deleteFromCloudinary(pid, "image").catch(() => undefined)
            )
        );
    }

    return { id };
};

const getPhotos = async (sport?: SportType) => {
    return prisma.photoEssay.findMany({
        where: sport ? { sport } : undefined,
        orderBy: { createdAt: "desc" },
    });
};

const createPhoto = async (
    payload: {
        title: string;
        titleRu?: string;
        caption: string;
        captionRu?: string;
        sport: SportType;
        venue: string;
        takenAt: string;
        credit: string;
    },
    file?: Express.Multer.File
) => {
    if (!file) {
        throw new AppError(status.BAD_REQUEST, "Photo file is required");
    }

