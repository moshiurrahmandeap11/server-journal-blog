import { VideoSourceType } from "@prisma/client";
import { z } from "zod";

const createArticle = z.object({
    title: z.string().trim().min(3, "Title must be at least 3 characters").max(180, "Title cannot exceed 180 characters"),
    titleRu: z.string().trim().max(180).optional(),
    summary: z.string().trim().min(10, "Summary must be at least 10 characters").max(400, "Summary cannot exceed 400 characters"),
    summaryRu: z.string().trim().max(400).optional(),
    content: z.string().trim().min(20, "Article body must be at least 20 characters"),
    contentRu: z.string().trim().optional(),
    sport: z.string().trim().min(2).max(60).default("FOOTBALL"),
    category: z.string().trim().min(2).max(60).default("MATCH_REPORT"),
    readMinutes: z.coerce.number().int().min(1).max(60).default(4),
    dateline: z.string().trim().min(2, "Dateline must be at least 2 characters").max(80, "Dateline cannot exceed 80 characters"),
    featured: z.union([z.boolean(), z.string().transform((v) => v === "true")]).default(false),
});

const createPhoto = z.object({
    title: z.string().trim().min(2, "Title must be at least 2 characters").max(140, "Title cannot exceed 140 characters"),
    titleRu: z.string().trim().max(140).optional(),
    caption: z.string().trim().min(3, "Caption must be at least 3 characters").max(300, "Caption cannot exceed 300 characters"),
    captionRu: z.string().trim().max(300).optional(),
    sport: z.string().trim().min(2).max(60).default("FOOTBALL"),
    venue: z.string().trim().min(2, "Venue must be at least 2 characters").max(100, "Venue cannot exceed 100 characters"),
    takenAt: z.string().trim().min(2, "Date must be at least 2 characters").max(40, "Date cannot exceed 40 characters"),
    credit: z.string().trim().min(2, "Credit must be at least 2 characters").max(80, "Credit cannot exceed 80 characters"),
});

const createVideo = z.object({
    title: z.string().trim().min(2, "Title must be at least 2 characters").max(140, "Title cannot exceed 140 characters"),
    titleRu: z.string().trim().max(140).optional(),
    summary: z.string().trim().min(3, "Summary must be at least 3 characters").max(300, "Summary cannot exceed 300 characters"),
    summaryRu: z.string().trim().max(300).optional(),
    sport: z.string().trim().min(2).max(60).default("FOOTBALL"),
    sourceType: z.nativeEnum(VideoSourceType).default(VideoSourceType.UPLOAD),
    youtubeUrl: z.string().trim().max(300).optional(),
    duration: z.string().trim().max(16).optional(),
    venue: z.string().trim().min(2, "Venue must be at least 2 characters").max(100, "Venue cannot exceed 100 characters"),
});

const updateBio = z.object({
    name: z.string().trim().min(2).max(80),
    nameRu: z.string().trim().max(80).optional(),
    roleTitle: z.string().trim().min(2).max(100),
    roleTitleRu: z.string().trim().max(100).optional(),
    bio: z.string().trim().min(10).max(600),
    bioRu: z.string().trim().max(600).optional(),
    beats: z.array(z.string().trim().min(1)).min(1),
    credentials: z.array(z.string().trim().min(1)).min(1),
    email: z.string().trim().email("Invalid email address"),
});

const optionalBoolean = z
    .union([z.boolean(), z.string().transform((v) => v === "true")])
    .optional();

const updateArticle = z.object({
    title: z.string().trim().min(3, "Title must be at least 3 characters").max(180, "Title cannot exceed 180 characters").optional(),
    titleRu: z.string().trim().max(180).optional(),
    summary: z.string().trim().min(10, "Summary must be at least 10 characters").max(400, "Summary cannot exceed 400 characters").optional(),
    summaryRu: z.string().trim().max(400).optional(),
    content: z.string().trim().min(20, "Article body must be at least 20 characters").optional(),
    contentRu: z.string().trim().optional(),
    sport: z.string().trim().min(2).max(60).optional(),
    category: z.string().trim().min(2).max(60).optional(),
    readMinutes: z.coerce.number().int().min(1).max(60).optional(),
    dateline: z.string().trim().min(2, "Dateline must be at least 2 characters").max(80, "Dateline cannot exceed 80 characters").optional(),
    featured: optionalBoolean,
    removeCoverImage: optionalBoolean,
    keepExtraImages: z.string().optional(),
});

const updatePhoto = z.object({
    title: z.string().trim().min(2, "Title must be at least 2 characters").max(140, "Title cannot exceed 140 characters").optional(),
    titleRu: z.string().trim().max(140).optional(),
    caption: z.string().trim().min(3, "Caption must be at least 3 characters").max(300, "Caption cannot exceed 300 characters").optional(),
    captionRu: z.string().trim().max(300).optional(),
    sport: z.string().trim().min(2).max(60).optional(),
    venue: z.string().trim().min(2, "Venue must be at least 2 characters").max(100, "Venue cannot exceed 100 characters").optional(),
    takenAt: z.string().trim().min(2, "Date must be at least 2 characters").max(40, "Date cannot exceed 40 characters").optional(),
    credit: z.string().trim().min(2, "Credit must be at least 2 characters").max(80, "Credit cannot exceed 80 characters").optional(),
});

const updateVideo = z.object({
    title: z.string().trim().min(2, "Title must be at least 2 characters").max(140, "Title cannot exceed 140 characters").optional(),
    titleRu: z.string().trim().max(140).optional(),
    summary: z.string().trim().min(3, "Summary must be at least 3 characters").max(300, "Summary cannot exceed 300 characters").optional(),
    summaryRu: z.string().trim().max(300).optional(),
    sport: z.string().trim().min(2).max(60).optional(),
    sourceType: z.nativeEnum(VideoSourceType).optional(),
    youtubeUrl: z.string().trim().max(300).optional(),
    duration: z.string().trim().max(16).optional(),
    venue: z.string().trim().min(2, "Venue must be at least 2 characters").max(100, "Venue cannot exceed 100 characters").optional(),
});

export const journalValidation = {
    createArticle,
    updateArticle,
    createPhoto,
    updatePhoto,
    createVideo,
    updateVideo,
    updateBio,
};
