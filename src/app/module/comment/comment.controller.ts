import { Request, Response } from "express";
import status from "http-status";
import AppError from "../../errorHelpers/AppError";
import { catchAsync } from "../../shared/catchAsync";
import { sendResponse } from "../../shared/sendResponse";
import { commentService } from "./comment.service";
import { commentValidation } from "./comment.validation";

const getComments = catchAsync(async (req: Request, res: Response) => {
    const parsed = commentValidation.getCommentsQuery.parse(req.query);
    const result = await commentService.getComments(parsed.targetType, parsed.targetId);

    sendResponse(res, {
        httpStatusCode: status.OK,
        success: true,
        message: "Comments fetched successfully",
        data: result,
    });
});

const createComment = catchAsync(async (req: Request, res: Response) => {
    const userId = req.user?.userId;
    if (!userId) {
        throw new AppError(status.UNAUTHORIZED, "Please log in to comment");
    }

    const parsed = commentValidation.createComment.parse(req.body);
    const comment = await commentService.createComment(userId, parsed);

    sendResponse(res, {
        httpStatusCode: status.CREATED,
        success: true,
        message: "Comment posted successfully",
        data: { comment },
    });
});

const deleteComment = catchAsync(async (req: Request, res: Response) => {
    const userId = req.user?.userId;
    const role = req.user?.role;
    if (!userId || !role) {
        throw new AppError(status.UNAUTHORIZED, "Unauthorized");
    }

    const result = await commentService.deleteComment(String(req.params.id), userId, role);

    sendResponse(res, {
        httpStatusCode: status.OK,
        success: true,
        message: "Comment deleted successfully",
        data: result,
    });
});

export const commentController = {
    getComments,
    createComment,
    deleteComment,
};
