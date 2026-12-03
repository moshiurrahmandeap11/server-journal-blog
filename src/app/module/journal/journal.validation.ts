import { ArticleCategory, SportType, VideoSourceType } from "@prisma/client";
import { z } from "zod";

const createArticle = z.object({
    title: z.string().trim().min(3, "Title is required").max(180),
    titleRu: z.string().trim().max(180).optional(),
    summary: z.string().trim().min(10, "Summary is required").max(400),
    summaryRu: z.string().trim().max(400).optional(),
    content: z.string().trim().min(20, "Article content is required"),
    contentRu: z.string().trim().optional(),
    sport: z.nativeEnum(SportType).default(SportType.FOOTBALL),
    category: z.nativeEnum(ArticleCategory).default(ArticleCategory.MATCH_REPORT),
    readMinutes: z.coerce.number().int().min(1).max(60).default(4),
    dateline: z.string().trim().min(2, "Dateline is required").max(80),
    featured: z.union([z.boolean(), z.string().transform((v) => v === "true")]).default(false),
});

const createPhoto = z.object({
    title: z.string().trim().min(2, "Title is required").max(140),
    titleRu: z.string().trim().max(140).optional(),
    caption: z.string().trim().min(3, "Caption is required").max(300),
    captionRu: z.string().trim().max(300).optional(),
    sport: z.nativeEnum(SportType).default(SportType.FOOTBALL),
    venue: z.string().trim().min(2, "Venue is required").max(100),
    takenAt: z.string().trim().min(2, "Date is required").max(40),
    credit: z.string().trim().min(2, "Credit is required").max(80),
});

const createVideo = z.object({
    title: z.string().trim().min(2, "Title is required").max(140),
    titleRu: z.string().trim().max(140).optional(),
    summary: z.string().trim().min(3, "Summary is required").max(300),
    summaryRu: z.string().trim().max(300).optional(),
    sport: z.nativeEnum(SportType).default(SportType.FOOTBALL),
    sourceType: z.nativeEnum(VideoSourceType).default(VideoSourceType.UPLOAD),
    youtubeUrl: z.string().trim().max(300).optional(),
    duration: z.string().trim().max(16).optional(),
    venue: z.string().trim().min(2, "Venue is required").max(100),
});

