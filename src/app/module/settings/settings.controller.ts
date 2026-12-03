import { Request, Response } from "express";
import status from "http-status";
import { catchAsync } from "../../shared/catchAsync";
import { sendResponse } from "../../shared/sendResponse";
import { settingsService } from "./settings.service";
import { settingsValidation } from "./settings.validation";

const getSettings = catchAsync(async (_req: Request, res: Response) => {
    const settings = await settingsService.getSettings();

    sendResponse(res, {
        httpStatusCode: status.OK,
        success: true,
        message: "Site settings fetched successfully",
        data: { settings },
    });
});

const updateSettings = catchAsync(async (req: Request, res: Response) => {
    const parsed = settingsValidation.updateSettings.parse(req.body);
    const settings = await settingsService.updateSettings(parsed, req.file);

    sendResponse(res, {
        httpStatusCode: status.OK,
        success: true,
        message: "Site settings updated successfully",
        data: { settings },
    });
});

export const settingsController = {
    getSettings,
    updateSettings,
};
