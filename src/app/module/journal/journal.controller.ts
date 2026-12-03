import { ArticleCategory, SportType } from "@prisma/client";
import { Request, Response } from "express";
import status from "http-status";
import AppError from "../../errorHelpers/AppError";
import { catchAsync } from "../../shared/catchAsync";
import { sendResponse } from "../../shared/sendResponse";
import { journalService } from "./journal.service";
import { journalValidation } from "./journal.validation";

const getArticles = catchAsync(async (req: Request, res: Response) => {
    const sport = typeof req.query.sport === "string" && req.query.sport in SportType
        ? (req.query.sport as SportType)
        : undefined;
    const category = typeof req.query.category === "string" && req.query.category in ArticleCategory
        ? (req.query.category as ArticleCategory)
        : undefined;

    const articles = await journalService.getArticles({ sport, category });

    sendResponse(res, {
        httpStatusCode: status.OK,
        success: true,
        message: "Articles fetched successfully",
        data: { articles },
    });
});

const getArticleBySlug = catchAsync(async (req: Request, res: Response) => {
    const article = await journalService.getArticleBySlug(String(req.params.slug));

    sendResponse(res, {
        httpStatusCode: status.OK,
        success: true,
        message: "Article fetched successfully",
        data: { article },
    });
});

const createArticle = catchAsync(async (req: Request, res: Response) => {
    const authorId = req.user?.userId;
    if (!authorId) {
        throw new AppError(status.UNAUTHORIZED, "Unauthorized");
    }

    const parsed = journalValidation.createArticle.parse(req.body);
    const files = req.files as {
        thumbnail?: Express.Multer.File[];
        cover?: Express.Multer.File[];
        extraImages?: Express.Multer.File[];
    } | undefined;
    const coverFile = files?.thumbnail?.[0] ?? files?.cover?.[0];
    const extraFiles = files?.extraImages ?? [];

