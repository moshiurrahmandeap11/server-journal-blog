import { CategoryType, VideoSourceType } from "@prisma/client";
import status from "http-status";
import AppError from "../../errorHelpers/AppError";
import { prisma } from "../../lib/prisma";
import { cloudinaryUtils } from "../../utils/cloudinary";
import { categoryService } from "../category/category.service";
import { translateService } from "../translate/translate.service";

const slugify = (text: string) =>
    text
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "")
        .slice(0, 70) || `dispatch-${Date.now()}`;

interface PaginationInput {
    page?: number;
    limit?: number;
}

const buildMeta = (total: number, page: number, limit: number) => ({
    page,
    limit,
    total,
    totalPages: Math.max(1, Math.ceil(total / limit)),
});

const getArticles = async (
    filters?: { sport?: string; category?: string },
    pagination?: PaginationInput
) => {
    const where = {
        published: true,
        ...(filters?.sport ? { sport: filters.sport } : {}),
        ...(filters?.category ? { category: filters.category } : {}),
    };
    const orderBy = [{ featured: "desc" as const }, { publishedAt: "desc" as const }];
    const include = {
        author: {
            select: { id: true, name: true, username: true, avatar: true },
        },
    };

    if (pagination?.page || pagination?.limit) {
        const page = pagination.page ?? 1;
        const limit = pagination.limit ?? 10;
        const [items, total] = await Promise.all([
            prisma.article.findMany({
                where,
                orderBy,
                include,
                skip: (page - 1) * limit,
                take: limit,
            }),
            prisma.article.count({ where }),
        ]);
        return { items, meta: buildMeta(total, page, limit) };
    }

    const items = await prisma.article.findMany({ where, orderBy, include });
    return { items, meta: undefined };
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
        sport: string;
        category: string;
        readMinutes: number;
        dateline: string;
        featured: boolean;
    },
    coverFile?: Express.Multer.File,
    extraFiles: Express.Multer.File[] = []
) => {
    await Promise.all([
        categoryService.ensureCategoryExists(payload.sport, CategoryType.SPORT),
        categoryService.ensureCategoryExists(payload.category, CategoryType.ARTICLE),
    ]);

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
            "image",
            { mimetype: coverFile.mimetype }
        );
        coverImage = uploaded.secure_url;
        coverPublicId = uploaded.public_id;
    }

    const uploadedExtras = extraFiles.length > 0
        ? await Promise.all(
            extraFiles.map((file) =>
                cloudinaryUtils.uploadBufferToCloudinary(file.buffer, "articles/gallery", "image", {
                    mimetype: file.mimetype,
                })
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

const safeDeleteImage = async (
    publicId: string | null | undefined,
    exclude?: { articleId?: string; photoId?: string }
) => {
    if (!publicId) return;

    const [photoRefs, heroRefs, articleCoverRefs, articleExtraRefs] = await Promise.all([
        prisma.photoEssay.count({
            where: {
                publicId,
                ...(exclude?.photoId ? { id: { not: exclude.photoId } } : {}),
            },
        }),
        prisma.heroImage.count({ where: { publicId } }),
        prisma.article.count({
            where: {
                coverPublicId: publicId,
                ...(exclude?.articleId ? { id: { not: exclude.articleId } } : {}),
            },
        }),
        prisma.article.count({
            where: {
                extraImagePublicIds: { has: publicId },
                ...(exclude?.articleId ? { id: { not: exclude.articleId } } : {}),
            },
        }),
    ]);

    if (photoRefs === 0 && heroRefs === 0 && articleCoverRefs === 0 && articleExtraRefs === 0) {
        await cloudinaryUtils.deleteFromCloudinary(publicId, "image").catch(() => undefined);
    }
};

const parseKeepExtraImages = (raw?: string): string[] | undefined => {
    if (raw === undefined) return undefined;
    try {
        const parsed = JSON.parse(raw);
        if (!Array.isArray(parsed)) {
            throw new AppError(status.BAD_REQUEST, "keepExtraImages must be a JSON array of URLs");
        }
        return parsed.filter((item): item is string => typeof item === "string");
    } catch (error) {
        if (error instanceof AppError) throw error;
        throw new AppError(status.BAD_REQUEST, "Invalid keepExtraImages JSON payload");
    }
};

const updateArticle = async (
    id: string,
    payload: {
        title?: string;
        titleRu?: string;
        summary?: string;
        summaryRu?: string;
        content?: string;
        contentRu?: string;
        sport?: string;
        category?: string;
        readMinutes?: number;
        dateline?: string;
        featured?: boolean;
        removeCoverImage?: boolean;
        keepExtraImages?: string;
    },
    coverFile?: Express.Multer.File,
    extraFiles: Express.Multer.File[] = []
) => {
    const existing = await prisma.article.findUnique({ where: { id } });
    if (!existing) {
        throw new AppError(status.NOT_FOUND, "Article not found");
    }

    const categoryTasks: Promise<unknown>[] = [];
    if (payload.sport) {
        categoryTasks.push(categoryService.ensureCategoryExists(payload.sport, CategoryType.SPORT));
    }
    if (payload.category) {
        categoryTasks.push(categoryService.ensureCategoryExists(payload.category, CategoryType.ARTICLE));
    }
    if (categoryTasks.length > 0) {
        await Promise.all(categoryTasks);
    }

    let coverImage = existing.coverImage;
    let coverPublicId = existing.coverPublicId;
    let oldCoverToDelete: string | null = null;

    if (coverFile) {
        const uploaded = await cloudinaryUtils.uploadBufferToCloudinary(
            coverFile.buffer,
            "articles",
            "image",
            { mimetype: coverFile.mimetype }
        );
        oldCoverToDelete =
            existing.coverPublicId ||
            (existing.coverImage ? cloudinaryUtils.extractPublicIdFromUrl(existing.coverImage) : null);
        coverImage = uploaded.secure_url;
        coverPublicId = uploaded.public_id;
    } else if (payload.removeCoverImage) {
        oldCoverToDelete =
            existing.coverPublicId ||
            (existing.coverImage ? cloudinaryUtils.extractPublicIdFromUrl(existing.coverImage) : null);
        coverImage = null;
        coverPublicId = null;
    }

    const keepUrls = parseKeepExtraImages(payload.keepExtraImages);
    const existingUrls = existing.extraImages ?? [];
    const existingPids = existing.extraImagePublicIds ?? [];
    const removedExtraPids: string[] = [];

    let nextExtraImages = [...existingUrls];
    let nextExtraPublicIds = [...existingPids];

    if (keepUrls !== undefined) {
        const keepSet = new Set(keepUrls);
        nextExtraImages = [];
        nextExtraPublicIds = [];

        existingUrls.forEach((url, idx) => {
            const pid = existingPids[idx] || cloudinaryUtils.extractPublicIdFromUrl(url) || "";
            if (keepSet.has(url)) {
                nextExtraImages.push(url);
                if (pid) nextExtraPublicIds.push(pid);
            } else if (pid) {
                removedExtraPids.push(pid);
            }
        });
    }

    if (extraFiles.length > 0) {
        const uploadedExtras = await Promise.all(
            extraFiles.map((file) =>
                cloudinaryUtils.uploadBufferToCloudinary(file.buffer, "articles/gallery", "image", {
                    mimetype: file.mimetype,
                })
            )
        );
        nextExtraImages.push(...uploadedExtras.map((item) => item.secure_url));
        nextExtraPublicIds.push(...uploadedExtras.map((item) => item.public_id));
    }

    const updated = await prisma.article.update({
        where: { id },
        data: {
            ...(payload.title !== undefined ? { title: payload.title } : {}),
            ...(payload.titleRu !== undefined ? { titleRu: payload.titleRu } : {}),
            ...(payload.summary !== undefined ? { summary: payload.summary } : {}),
            ...(payload.summaryRu !== undefined ? { summaryRu: payload.summaryRu } : {}),
            ...(payload.content !== undefined ? { content: payload.content } : {}),
            ...(payload.contentRu !== undefined ? { contentRu: payload.contentRu } : {}),
            ...(payload.sport !== undefined ? { sport: payload.sport } : {}),
            ...(payload.category !== undefined ? { category: payload.category } : {}),
            ...(payload.readMinutes !== undefined ? { readMinutes: payload.readMinutes } : {}),
            ...(payload.dateline !== undefined ? { dateline: payload.dateline } : {}),
            ...(payload.featured !== undefined ? { featured: payload.featured } : {}),
            coverImage,
            coverPublicId,
            extraImages: nextExtraImages,
            extraImagePublicIds: nextExtraPublicIds,
        },
        include: {
            author: {
                select: { id: true, name: true, username: true, avatar: true },
            },
        },
    });

    if (oldCoverToDelete && oldCoverToDelete !== coverPublicId) {
        await safeDeleteImage(oldCoverToDelete, { articleId: id });
    }
    if (removedExtraPids.length > 0) {
        await Promise.all(removedExtraPids.map((pid) => safeDeleteImage(pid, { articleId: id })));
    }

    return updated;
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
        const [photoRefs, heroRefs] = await Promise.all([
            prisma.photoEssay.count({ where: { publicId } }),
            prisma.heroImage.count({ where: { publicId } }),
        ]);

        if (photoRefs === 0 && heroRefs === 0) {
            await cloudinaryUtils.deleteFromCloudinary(publicId, "image").catch(() => undefined);
        }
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

const getPhotos = async (sport?: string, pagination?: PaginationInput) => {
    const where = sport ? { sport } : undefined;
    const orderBy = [{ createdAt: "desc" as const }, { id: "desc" as const }];

    if (pagination?.page || pagination?.limit) {
        const page = pagination.page ?? 1;
        const limit = pagination.limit ?? 10;
        const [items, total] = await Promise.all([
            prisma.photoEssay.findMany({
                where,
                orderBy,
                skip: (page - 1) * limit,
                take: limit,
            }),
            prisma.photoEssay.count({ where }),
        ]);
        return { items, meta: buildMeta(total, page, limit) };
    }

    const items = await prisma.photoEssay.findMany({ where, orderBy });
    return { items, meta: undefined };
};

const createPhoto = async (
    payload: {
        title: string;
        titleRu?: string;
        caption: string;
        captionRu?: string;
        sport: string;
        venue: string;
        takenAt: string;
        credit: string;
    },
    file?: Express.Multer.File
) => {
    if (!file) {
        throw new AppError(status.BAD_REQUEST, "Photo file is required");
    }

    await categoryService.ensureCategoryExists(payload.sport, CategoryType.SPORT);

    const uploaded = await cloudinaryUtils.uploadBufferToCloudinary(
        file.buffer,
        "photos",
        "image",
        { mimetype: file.mimetype }
    );

    return prisma.photoEssay.create({
        data: {
            ...payload,
            imageUrl: uploaded.secure_url,
            publicId: uploaded.public_id,
        },
    });
};

const updatePhoto = async (
    id: string,
    payload: {
        title?: string;
        titleRu?: string;
        caption?: string;
        captionRu?: string;
        sport?: string;
        venue?: string;
        takenAt?: string;
        credit?: string;
    },
    file?: Express.Multer.File
) => {
    const existing = await prisma.photoEssay.findUnique({ where: { id } });
    if (!existing) {
        throw new AppError(status.NOT_FOUND, "Photo essay not found");
    }

    if (payload.sport) {
        await categoryService.ensureCategoryExists(payload.sport, CategoryType.SPORT);
    }

    let imageUrl = existing.imageUrl;
    let publicId = existing.publicId;
    let oldPublicIdToDelete: string | null = null;

    if (file) {
        const uploaded = await cloudinaryUtils.uploadBufferToCloudinary(
            file.buffer,
            "photos",
            "image",
            { mimetype: file.mimetype }
        );
        oldPublicIdToDelete =
            existing.publicId || cloudinaryUtils.extractPublicIdFromUrl(existing.imageUrl);
        imageUrl = uploaded.secure_url;
        publicId = uploaded.public_id;
    }

    const updated = await prisma.photoEssay.update({
        where: { id },
        data: {
            ...(payload.title !== undefined ? { title: payload.title } : {}),
            ...(payload.titleRu !== undefined ? { titleRu: payload.titleRu } : {}),
            ...(payload.caption !== undefined ? { caption: payload.caption } : {}),
            ...(payload.captionRu !== undefined ? { captionRu: payload.captionRu } : {}),
            ...(payload.sport !== undefined ? { sport: payload.sport } : {}),
            ...(payload.venue !== undefined ? { venue: payload.venue } : {}),
            ...(payload.takenAt !== undefined ? { takenAt: payload.takenAt } : {}),
            ...(payload.credit !== undefined ? { credit: payload.credit } : {}),
            imageUrl,
            publicId,
        },
    });

    if (oldPublicIdToDelete && oldPublicIdToDelete !== publicId) {
        await safeDeleteImage(oldPublicIdToDelete, { photoId: id });
    }

    return updated;
};

const deletePhoto = async (id: string) => {
    const existing = await prisma.photoEssay.findUnique({ where: { id } });
    if (!existing) {
        throw new AppError(status.NOT_FOUND, "Photo essay not found");
    }

    await prisma.photoEssay.delete({ where: { id } });

    const publicId =
        existing.publicId ||
        cloudinaryUtils.extractPublicIdFromUrl(existing.imageUrl);

    if (publicId) {
        const [photoRefs, heroRefs] = await Promise.all([
            prisma.photoEssay.count({ where: { publicId } }),
            prisma.heroImage.count({ where: { publicId } }),
        ]);

        if (photoRefs === 0 && heroRefs === 0) {
            await cloudinaryUtils.deleteFromCloudinary(publicId, "image").catch(() => undefined);
        }
    }

    return { id };
};

const getVideos = async (sport?: string, pagination?: PaginationInput) => {
    const where = sport ? { sport } : undefined;
    const orderBy = [{ createdAt: "desc" as const }, { id: "desc" as const }];

    if (pagination?.page || pagination?.limit) {
        const page = pagination.page ?? 1;
        const limit = pagination.limit ?? 10;
        const [items, total] = await Promise.all([
            prisma.videoDispatch.findMany({
                where,
                orderBy,
                skip: (page - 1) * limit,
                take: limit,
            }),
            prisma.videoDispatch.count({ where }),
        ]);
        return { items, meta: buildMeta(total, page, limit) };
    }

    const items = await prisma.videoDispatch.findMany({ where, orderBy });
    return { items, meta: undefined };
};

const formatVideoDuration = (seconds?: number): string => {
    if (!seconds || !Number.isFinite(seconds) || seconds <= 0) return "00:00";
    const total = Math.round(seconds);
    const hrs = Math.floor(total / 3600);
    const mins = Math.floor((total % 3600) / 60);
    const secs = total % 60;
    if (hrs > 0) {
        return `${String(hrs).padStart(2, "0")}:${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
    }
    return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
};

const extractYouTubeId = (url: string): string | null => {
    const trimmed = url.trim();
    if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) return trimmed;
    const match = trimmed.match(
        /(?:youtube\.com\/(?:watch\?.*v=|embed\/|shorts\/|live\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/
    );
    return match ? match[1] : null;
};

const parseIsoDurationSeconds = (iso: string): number | null => {
    const m = iso.match(/^PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/i);
    if (!m) return null;
    const hrs = Number(m[1] || 0);
    const mins = Number(m[2] || 0);
    const secs = Number(m[3] || 0);
    const total = hrs * 3600 + mins * 60 + secs;
    return total > 0 ? total : null;
};

const fetchYouTubeDuration = async (youtubeId: string): Promise<string | null> => {
    try {
        const res = await fetch(`https://www.youtube.com/watch?v=${youtubeId}`, {
            headers: {
                "User-Agent":
                    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0.0.0 Safari/537.36",
                "Accept-Language": "en-US,en;q=0.9",
            },
            signal: AbortSignal.timeout(6000),
        });
        if (!res.ok) return null;

        const html = await res.text();
        const lenMatch = html.match(/"lengthSeconds":"(\d+)"/);
        if (lenMatch) {
            const formatted = formatVideoDuration(Number(lenMatch[1]));
            return formatted !== "00:00" ? formatted : null;
        }

        const msMatch = html.match(/"approxDurationMs":"(\d+)"/);
        if (msMatch) {
            const formatted = formatVideoDuration(Number(msMatch[1]) / 1000);
            return formatted !== "00:00" ? formatted : null;
        }

        const metaMatch = html.match(/itemprop="duration" content="([^"]+)"/);
        if (metaMatch) {
            const secs = parseIsoDurationSeconds(metaMatch[1]);
            if (secs) return formatVideoDuration(secs);
        }

        return null;
    } catch {
        return null;
    }
};

const fetchYouTubeTitle = async (youtubeId: string): Promise<string> => {
    try {
        const res = await fetch(
            `https://www.youtube.com/oembed?url=${encodeURIComponent(
                `https://www.youtube.com/watch?v=${youtubeId}`
            )}&format=json`,
            { signal: AbortSignal.timeout(5000) }
        );
        if (!res.ok) return "";
        const data = (await res.json()) as { title?: string };
        return typeof data.title === "string" ? data.title.trim().slice(0, 140) : "";
    } catch {
        return "";
    }
};

const getYouTubeMeta = async (url: string) => {
    const youtubeId = extractYouTubeId(url);
    if (!youtubeId) {
        throw new AppError(status.BAD_REQUEST, "Invalid YouTube URL");
    }

    const [duration, rawTitle] = await Promise.all([
        fetchYouTubeDuration(youtubeId),
        fetchYouTubeTitle(youtubeId),
    ]);

    let title = "";
    let titleRu = "";

    if (rawTitle) {
        const isRussian = /[\u0400-\u04FF]/.test(rawTitle);
        if (isRussian) {
            titleRu = rawTitle;
            title = await translateService
                .translateText({
                    text: rawTitle,
                    sourceLang: "ru",
                    targetLang: "en",
                    format: "text",
                })
                .then((r) => r.translatedText.trim().slice(0, 140))
                .catch(() => "");
        } else {
            title = rawTitle;
            titleRu = await translateService
                .translateText({
                    text: rawTitle,
                    sourceLang: "en",
                    targetLang: "ru",
                    format: "text",
                })
                .then((r) => r.translatedText.trim().slice(0, 140))
                .catch(() => "");
        }
    }

    return {
        youtubeId,
        duration: duration ?? "",
        title,
        titleRu,
        thumbnailUrl: `https://i.ytimg.com/vi/${youtubeId}/hqdefault.jpg`,
    };
};

const createVideo = async (
    payload: {
        title: string;
        titleRu?: string;
        summary: string;
        summaryRu?: string;
        sport: string;
        sourceType: VideoSourceType;
        youtubeUrl?: string;
        duration?: string;
        venue: string;
    },
    files?: {
        video?: Express.Multer.File[];
        thumbnail?: Express.Multer.File[];
    }
) => {
    await categoryService.ensureCategoryExists(payload.sport, CategoryType.SPORT);

    let thumbnailUrl: string | null = null;
    let thumbPublicId: string | null = null;

    const thumbFile = files?.thumbnail?.[0];
    if (thumbFile) {
        const uploadedThumb = await cloudinaryUtils.uploadBufferToCloudinary(
            thumbFile.buffer,
            "videos/thumbnails",
            "image",
            { mimetype: thumbFile.mimetype }
        );
        thumbnailUrl = uploadedThumb.secure_url;
        thumbPublicId = uploadedThumb.public_id;
    }

    if (payload.sourceType === VideoSourceType.YOUTUBE) {
        const youtubeId = payload.youtubeUrl ? extractYouTubeId(payload.youtubeUrl) : null;
        if (!youtubeId) {
            throw new AppError(status.BAD_REQUEST, "Valid YouTube video URL is required");
        }

        if (!thumbnailUrl) {
            thumbnailUrl = `https://i.ytimg.com/vi/${youtubeId}/hqdefault.jpg`;
        }

        const resolvedDuration =
            payload.duration?.trim() ||
            (await fetchYouTubeDuration(youtubeId)) ||
            "00:00";

        return prisma.videoDispatch.create({
            data: {
                title: payload.title,
                titleRu: payload.titleRu,
                summary: payload.summary,
                summaryRu: payload.summaryRu,
                sport: payload.sport,
                sourceType: VideoSourceType.YOUTUBE,
                videoUrl: `https://www.youtube.com/watch?v=${youtubeId}`,
                youtubeId,
                publicId: null,
                duration: resolvedDuration,
                venue: payload.venue,
                thumbnailUrl,
                thumbPublicId,
            },
        });
    }

    const videoFile = files?.video?.[0];
    if (!videoFile) {
        throw new AppError(status.BAD_REQUEST, "Video file is required");
    }

    const uploadedVideo = await cloudinaryUtils.uploadBufferToCloudinary(
        videoFile.buffer,
        "videos",
        "video"
    );

    const resolvedDuration =
        payload.duration?.trim() || formatVideoDuration(uploadedVideo.duration);

    return prisma.videoDispatch.create({
        data: {
            title: payload.title,
            titleRu: payload.titleRu,
            summary: payload.summary,
            summaryRu: payload.summaryRu,
            sport: payload.sport,
            sourceType: VideoSourceType.UPLOAD,
            duration: resolvedDuration,
            venue: payload.venue,
            videoUrl: uploadedVideo.secure_url,
            youtubeId: null,
            publicId: uploadedVideo.public_id,
            thumbnailUrl,
            thumbPublicId,
        },
    });
};

const updateVideo = async (
    id: string,
    payload: {
        title?: string;
        titleRu?: string;
        summary?: string;
        summaryRu?: string;
        sport?: string;
        sourceType?: VideoSourceType;
        youtubeUrl?: string;
        duration?: string;
        venue?: string;
    },
    files?: {
        video?: Express.Multer.File[];
        thumbnail?: Express.Multer.File[];
    }
) => {
    const existing = await prisma.videoDispatch.findUnique({ where: { id } });
    if (!existing) {
        throw new AppError(status.NOT_FOUND, "Video dispatch not found");
    }

    if (payload.sport) {
        await categoryService.ensureCategoryExists(payload.sport, CategoryType.SPORT);
    }

    const nextSourceType = payload.sourceType ?? existing.sourceType;
    const thumbFile = files?.thumbnail?.[0];
    const videoFile = files?.video?.[0];

    let thumbnailUrl = existing.thumbnailUrl;
    let thumbPublicId = existing.thumbPublicId;
    let oldThumbToDelete: string | null = null;

    if (thumbFile) {
        const uploadedThumb = await cloudinaryUtils.uploadBufferToCloudinary(
            thumbFile.buffer,
            "videos/thumbnails",
            "image",
            { mimetype: thumbFile.mimetype }
        );
        oldThumbToDelete =
            existing.thumbPublicId ||
            (existing.thumbnailUrl && existing.thumbnailUrl.includes("cloudinary.com")
                ? cloudinaryUtils.extractPublicIdFromUrl(existing.thumbnailUrl)
                : null);
        thumbnailUrl = uploadedThumb.secure_url;
        thumbPublicId = uploadedThumb.public_id;
    }

    let videoUrl = existing.videoUrl;
    let youtubeId = existing.youtubeId;
    let publicId = existing.publicId;
    let duration = existing.duration;
    let oldVideoToDelete: string | null = null;

    if (nextSourceType === VideoSourceType.YOUTUBE) {
        const resolvedYoutubeId = payload.youtubeUrl
            ? extractYouTubeId(payload.youtubeUrl)
            : existing.sourceType === VideoSourceType.YOUTUBE
              ? existing.youtubeId
              : null;

        if (!resolvedYoutubeId) {
            throw new AppError(status.BAD_REQUEST, "Valid YouTube video URL is required");
        }

        const youtubeChanged =
            existing.sourceType !== VideoSourceType.YOUTUBE ||
            resolvedYoutubeId !== existing.youtubeId;

        if (existing.sourceType === VideoSourceType.UPLOAD) {
            oldVideoToDelete =
                existing.publicId || cloudinaryUtils.extractPublicIdFromUrl(existing.videoUrl);
        }

        youtubeId = resolvedYoutubeId;
        videoUrl = `https://www.youtube.com/watch?v=${resolvedYoutubeId}`;
        publicId = null;

        if (!thumbFile && (!thumbnailUrl || (youtubeChanged && thumbnailUrl.includes("i.ytimg.com")))) {
            thumbnailUrl = `https://i.ytimg.com/vi/${resolvedYoutubeId}/hqdefault.jpg`;
        }

        if (payload.duration?.trim()) {
            duration = payload.duration.trim();
        } else if (youtubeChanged) {
            duration = (await fetchYouTubeDuration(resolvedYoutubeId)) || existing.duration || "00:00";
        }
    } else {
        if (videoFile) {
            const uploadedVideo = await cloudinaryUtils.uploadBufferToCloudinary(
                videoFile.buffer,
                "videos",
                "video"
            );
            if (existing.sourceType === VideoSourceType.UPLOAD) {
                oldVideoToDelete =
                    existing.publicId || cloudinaryUtils.extractPublicIdFromUrl(existing.videoUrl);
            }
            videoUrl = uploadedVideo.secure_url;
            publicId = uploadedVideo.public_id;
            youtubeId = null;
            duration = payload.duration?.trim() || formatVideoDuration(uploadedVideo.duration);
        } else if (existing.sourceType !== VideoSourceType.UPLOAD) {
            throw new AppError(
                status.BAD_REQUEST,
                "Video file is required when switching to upload source"
            );
        } else if (payload.duration?.trim()) {
            duration = payload.duration.trim();
        }
    }

    const updated = await prisma.videoDispatch.update({
        where: { id },
        data: {
            ...(payload.title !== undefined ? { title: payload.title } : {}),
            ...(payload.titleRu !== undefined ? { titleRu: payload.titleRu } : {}),
            ...(payload.summary !== undefined ? { summary: payload.summary } : {}),
            ...(payload.summaryRu !== undefined ? { summaryRu: payload.summaryRu } : {}),
            ...(payload.sport !== undefined ? { sport: payload.sport } : {}),
            ...(payload.venue !== undefined ? { venue: payload.venue } : {}),
            sourceType: nextSourceType,
            videoUrl,
            youtubeId,
            publicId,
            duration,
            thumbnailUrl,
            thumbPublicId,
        },
    });

    if (oldVideoToDelete && oldVideoToDelete !== publicId) {
        await cloudinaryUtils.deleteFromCloudinary(oldVideoToDelete, "video").catch(() => undefined);
    }
    if (oldThumbToDelete && oldThumbToDelete !== thumbPublicId) {
        await cloudinaryUtils.deleteFromCloudinary(oldThumbToDelete, "image").catch(() => undefined);
    }

    return updated;
};

const deleteVideo = async (id: string) => {
    const existing = await prisma.videoDispatch.findUnique({ where: { id } });
    if (!existing) {
        throw new AppError(status.NOT_FOUND, "Video dispatch not found");
    }

    await prisma.videoDispatch.delete({ where: { id } });

    if (existing.sourceType === VideoSourceType.UPLOAD) {
        const videoPid =
            existing.publicId ||
            cloudinaryUtils.extractPublicIdFromUrl(existing.videoUrl);
        if (videoPid) {
            await cloudinaryUtils.deleteFromCloudinary(videoPid, "video").catch(() => undefined);
        }
    }

    const thumbPid =
        existing.thumbPublicId ||
        (existing.thumbnailUrl && existing.thumbnailUrl.includes("cloudinary.com")
            ? cloudinaryUtils.extractPublicIdFromUrl(existing.thumbnailUrl)
            : null);
    if (thumbPid) {
        await cloudinaryUtils.deleteFromCloudinary(thumbPid, "image").catch(() => undefined);
    }

    return { id };
};

const getBio = async () => {
    return prisma.journalistBio.findFirst();
};

const updateBio = async (payload: {
    name: string;
    nameRu?: string;
    roleTitle: string;
    roleTitleRu?: string;
    bio: string;
    bioRu?: string;
    beats: string[];
    credentials: string[];
    email: string;
}) => {
    const existing = await prisma.journalistBio.findFirst();
    if (existing) {
        return prisma.journalistBio.update({
            where: { id: existing.id },
            data: payload,
        });
    }
    return prisma.journalistBio.create({ data: payload });
};

const uploadBioIntroVideo = async (file?: Express.Multer.File) => {
    if (!file || !file.mimetype.startsWith("video/")) {
        throw new AppError(status.BAD_REQUEST, "A valid video file is required");
    }

    const existing = await prisma.journalistBio.findFirst();
    if (!existing) {
        throw new AppError(
            status.BAD_REQUEST,
            "Save journalist bio details before uploading an intro video"
        );
    }

    const uploaded = await cloudinaryUtils.uploadBufferToCloudinary(
        file.buffer,
        "journalist/intro-video",
        "video"
    );

    if (existing.introVideoPublicId) {
        await cloudinaryUtils
            .deleteFromCloudinary(existing.introVideoPublicId, "video")
            .catch(() => undefined);
    }

    return prisma.journalistBio.update({
        where: { id: existing.id },
        data: {
            introVideoUrl: uploaded.secure_url,
            introVideoPublicId: uploaded.public_id,
        },
    });
};

const deleteBioIntroVideo = async () => {
    const existing = await prisma.journalistBio.findFirst();
    if (!existing) {
        throw new AppError(status.NOT_FOUND, "Journalist bio not found");
    }

    if (existing.introVideoPublicId) {
        await cloudinaryUtils
            .deleteFromCloudinary(existing.introVideoPublicId, "video")
            .catch(() => undefined);
    }

    return prisma.journalistBio.update({
        where: { id: existing.id },
        data: {
            introVideoUrl: null,
            introVideoPublicId: null,
        },
    });
};

export const journalService = {
    getArticles,
    getArticleBySlug,
    createArticle,
    updateArticle,
    deleteArticle,
    getPhotos,
    createPhoto,
    updatePhoto,
    deletePhoto,
    getVideos,
    getYouTubeMeta,
    createVideo,
    updateVideo,
    deleteVideo,
    getBio,
    updateBio,
    uploadBioIntroVideo,
    deleteBioIntroVideo,
};
