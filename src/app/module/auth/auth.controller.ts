import { Request, Response } from "express";
import status from "http-status";
import AppError from "../../errorHelpers/AppError";
import { catchAsync } from "../../shared/catchAsync";
import { sendResponse } from "../../shared/sendResponse";
import { CookieUtils } from "../../utils/cookie";
import { tokenUtils } from "../../utils/token";
import { authService } from "./auth.service";

const getRequestMeta = (req: Request) => ({
    ipAddress: req.ip,
    userAgent: req.headers["user-agent"],
});

const registerUser = catchAsync(async (req: Request, res: Response) => {
    const result = await authService.registerUser(req.body, getRequestMeta(req));

    tokenUtils.setAccessTokenCookie(res, result.accessToken);
    tokenUtils.setRefreshTokenCookie(res, result.refreshToken);

    sendResponse(res, {
        httpStatusCode: status.CREATED,
        success: true,
        message: "User registered successfully",
        data: { user: result.user },
    });
});

const loginUser = catchAsync(async (req: Request, res: Response) => {
    const result = await authService.loginUser(req.body, getRequestMeta(req));

    tokenUtils.setAccessTokenCookie(res, result.accessToken);
    tokenUtils.setRefreshTokenCookie(res, result.refreshToken);

    sendResponse(res, {
        httpStatusCode: status.OK,
        success: true,
        message: "Logged in successfully",
        data: { user: result.user },
    });
});

const getMe = catchAsync(async (req: Request, res: Response) => {
    const userId = req.user?.userId;
    if (!userId) {
        throw new AppError(status.UNAUTHORIZED, "Unauthorized");
    }

    const user = await authService.getMe(userId);

    sendResponse(res, {
        httpStatusCode: status.OK,
        success: true,
        message: "User profile fetched successfully",
        data: { user },
    });
});

const refreshToken = catchAsync(async (req: Request, res: Response) => {
    const token = CookieUtils.getCookie(req, "refreshToken");
    if (!token) {
        throw new AppError(status.UNAUTHORIZED, "Refresh token not provided");
    }

    const result = await authService.refreshUserToken(token);

    tokenUtils.setAccessTokenCookie(res, result.accessToken);
    tokenUtils.setRefreshTokenCookie(res, result.refreshToken);

    sendResponse(res, {
        httpStatusCode: status.OK,
        success: true,
        message: "Tokens refreshed successfully",
        data: { user: result.user },
    });
});

const logoutUser = catchAsync(async (req: Request, res: Response) => {
    const token = CookieUtils.getCookie(req, "refreshToken");
    await authService.logoutUser(token);

    tokenUtils.clearAuthCookies(res);

    sendResponse(res, {
        httpStatusCode: status.OK,
        success: true,
        message: "Logged out successfully",
    });
});

const getMySessions = catchAsync(async (req: Request, res: Response) => {
    const userId = req.user?.userId;
    if (!userId) {
        throw new AppError(status.UNAUTHORIZED, "Unauthorized");
    }

    const sessions = await authService.getMySessions(userId);

    sendResponse(res, {
        httpStatusCode: status.OK,
        success: true,
        message: "Active sessions fetched successfully",
        data: { sessions },
    });
});

const changePassword = catchAsync(async (req: Request, res: Response) => {
    const userId = req.user?.userId;
    if (!userId) {
        throw new AppError(status.UNAUTHORIZED, "Unauthorized");
    }

    const result = await authService.changePassword(userId, req.body);
    tokenUtils.clearAuthCookies(res);

    sendResponse(res, {
        httpStatusCode: status.OK,
        success: true,
        message: result.message,
    });
});

const updateAvatar = catchAsync(async (req: Request, res: Response) => {
    const userId = req.user?.userId;
    if (!userId) {
        throw new AppError(status.UNAUTHORIZED, "Unauthorized");
    }

    const user = await authService.updateAvatar(userId, req.file);

    sendResponse(res, {
        httpStatusCode: status.OK,
        success: true,
        message: "Profile picture updated successfully",
        data: { user },
    });
});

const removeAvatar = catchAsync(async (req: Request, res: Response) => {
    const userId = req.user?.userId;
    if (!userId) {
        throw new AppError(status.UNAUTHORIZED, "Unauthorized");
    }

    const user = await authService.removeAvatar(userId);

    sendResponse(res, {
        httpStatusCode: status.OK,
        success: true,
        message: "Profile picture removed successfully",
        data: { user },
    });
});

export const authController = {
    registerUser,
    loginUser,
    getMe,
    refreshToken,
    logoutUser,
    getMySessions,
    changePassword,
    updateAvatar,
    removeAvatar,
};
