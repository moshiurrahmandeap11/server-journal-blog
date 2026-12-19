import { Request, Response } from "express";
import status from "http-status";
import AppError from "../../errorHelpers/AppError";
import { catchAsync } from "../../shared/catchAsync";
import { sendResponse } from "../../shared/sendResponse";
import { journalService } from "./journal.service";
import { journalValidation } from "./journal.validation";

const parsePagination = (query: Request["query"]) => {
    const hasPage = query.page !== undefined;
    const hasLimit = query.limit !== undefined;
    if (!hasPage && !hasLimit) return undefined;
    const rawPage = Number(query.page);
    const rawLimit = Number(query.limit);
    return {
        page: Number.isFinite(rawPage) && rawPage >= 1 ? Math.floor(rawPage) : 1,
        limit:
            Number.isFinite(rawLimit) && rawLimit >= 1
                ? Math.min(50, Math.floor(rawLimit))
                : 10,
    };
};

const getArticles = catchAsync(async (req: Request, res: Response) => {
    const sport = typeof req.query.sport === "string" && req.query.sport.trim()
        ? req.query.sport.trim()
        : undefined;
    const category = typeof req.query.category === "string" && req.query.category.trim()
        ? req.query.category.trim()
        : undefined;
    const pagination = parsePagination(req.query);

    const { items: articles, meta } = await journalService.getArticles(
        { sport, category },
        pagination
    );

    sendResponse(res, {
        httpStatusCode: status.OK,
        success: true,
        message: "Articles fetched successfully",
        data: { articles },
        ...(meta ? { meta } : {}),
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

    const article = await journalService.createArticle(authorId, parsed, coverFile, extraFiles);

    sendResponse(res, {
        httpStatusCode: status.CREATED,
        success: true,
        message: "Article published successfully",
        data: { article },
    });
});

const updateArticle = catchAsync(async (req: Request, res: Response) => {
    const parsed = journalValidation.updateArticle.parse(req.body);
    const files = req.files as {
        thumbnail?: Express.Multer.File[];
        cover?: Express.Multer.File[];
        extraImages?: Express.Multer.File[];
    } | undefined;
    const coverFile = files?.thumbnail?.[0] ?? files?.cover?.[0];
    const extraFiles = files?.extraImages ?? [];

    const article = await journalService.updateArticle(
        String(req.params.id),
        parsed,
        coverFile,
        extraFiles
    );

    sendResponse(res, {
        httpStatusCode: status.OK,
        success: true,
        message: "Article updated successfully",
        data: { article },
    });
});

const deleteArticle = catchAsync(async (req: Request, res: Response) => {
    const result = await journalService.deleteArticle(String(req.params.id));

    sendResponse(res, {
        httpStatusCode: status.OK,
        success: true,
        message: "Article deleted successfully",
        data: result,
    });
});

const getPhotos = catchAsync(async (req: Request, res: Response) => {
    const sport = typeof req.query.sport === "string" && req.query.sport.trim()
        ? req.query.sport.trim()
        : undefined;
    const pagination = parsePagination(req.query);

    const { items: photos, meta } = await journalService.getPhotos(sport, pagination);

    sendResponse(res, {
        httpStatusCode: status.OK,
        success: true,
        message: "Photos fetched successfully",
        data: { photos },
        ...(meta ? { meta } : {}),
    });
});

const createPhoto = catchAsync(async (req: Request, res: Response) => {
    const parsed = journalValidation.createPhoto.parse(req.body);
    const photo = await journalService.createPhoto(parsed, req.file);

    sendResponse(res, {
        httpStatusCode: status.CREATED,
        success: true,
        message: "Photo uploaded successfully",
        data: { photo },
    });
});

const updatePhoto = catchAsync(async (req: Request, res: Response) => {
    const parsed = journalValidation.updatePhoto.parse(req.body);
    const photo = await journalService.updatePhoto(String(req.params.id), parsed, req.file);

    sendResponse(res, {
        httpStatusCode: status.OK,
        success: true,
        message: "Photo updated successfully",
        data: { photo },
    });
});

const deletePhoto = catchAsync(async (req: Request, res: Response) => {
    const result = await journalService.deletePhoto(String(req.params.id));

    sendResponse(res, {
        httpStatusCode: status.OK,
        success: true,
        message: "Photo deleted successfully",
        data: result,
    });
});

const getVideos = catchAsync(async (req: Request, res: Response) => {
    const sport = typeof req.query.sport === "string" && req.query.sport.trim()
        ? req.query.sport.trim()
        : undefined;
    const pagination = parsePagination(req.query);

    const { items: videos, meta } = await journalService.getVideos(sport, pagination);

    sendResponse(res, {
        httpStatusCode: status.OK,
        success: true,
        message: "Videos fetched successfully",
        data: { videos },
        ...(meta ? { meta } : {}),
    });
});

const getYouTubeMeta = catchAsync(async (req: Request, res: Response) => {
    const url = typeof req.query.url === "string" ? req.query.url : "";
    const meta = await journalService.getYouTubeMeta(url);

    sendResponse(res, {
        httpStatusCode: status.OK,
        success: true,
        message: "YouTube metadata fetched successfully",
        data: meta,
    });
});

const createVideo = catchAsync(async (req: Request, res: Response) => {
    const parsed = journalValidation.createVideo.parse(req.body);
    const files = req.files as {
        video?: Express.Multer.File[];
        thumbnail?: Express.Multer.File[];
    } | undefined;

    const video = await journalService.createVideo(parsed, files);

    sendResponse(res, {
        httpStatusCode: status.CREATED,
        success: true,
        message: "Video uploaded successfully",
        data: { video },
    });
});

const updateVideo = catchAsync(async (req: Request, res: Response) => {
    const parsed = journalValidation.updateVideo.parse(req.body);
    const files = req.files as {
        video?: Express.Multer.File[];
        thumbnail?: Express.Multer.File[];
    } | undefined;

    const video = await journalService.updateVideo(String(req.params.id), parsed, files);

    sendResponse(res, {
        httpStatusCode: status.OK,
        success: true,
        message: "Video updated successfully",
        data: { video },
    });
});

const deleteVideo = catchAsync(async (req: Request, res: Response) => {
    const result = await journalService.deleteVideo(String(req.params.id));

    sendResponse(res, {
        httpStatusCode: status.OK,
        success: true,
        message: "Video deleted successfully",
        data: result,
    });
});

const getBio = catchAsync(async (_req: Request, res: Response) => {
    const bio = await journalService.getBio();

    sendResponse(res, {
        httpStatusCode: status.OK,
        success: true,
        message: "Bio fetched successfully",
        data: { bio },
    });
});

const updateBio = catchAsync(async (req: Request, res: Response) => {
    const parsed = journalValidation.updateBio.parse(req.body);
    const bio = await journalService.updateBio(parsed);

    sendResponse(res, {
        httpStatusCode: status.OK,
        success: true,
        message: "Bio updated successfully",
        data: { bio },
    });
});

const uploadBioIntroVideo = catchAsync(async (req: Request, res: Response) => {
    const bio = await journalService.uploadBioIntroVideo(req.file);

    sendResponse(res, {
        httpStatusCode: status.OK,
        success: true,
        message: "Journalist intro video uploaded successfully",
        data: { bio },
    });
});

const deleteBioIntroVideo = catchAsync(async (_req: Request, res: Response) => {
    const bio = await journalService.deleteBioIntroVideo();

    sendResponse(res, {
        httpStatusCode: status.OK,
        success: true,
        message: "Journalist intro video removed successfully",
        data: { bio },
    });
});

export const journalController = {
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
