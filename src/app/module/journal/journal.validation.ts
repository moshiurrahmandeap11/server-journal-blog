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

