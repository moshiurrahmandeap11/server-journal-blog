import { Request, Response } from "express";
import status from "http-status";
import { catchAsync } from "../../shared/catchAsync";
import { sendResponse } from "../../shared/sendResponse";
import { translateService } from "./translate.service";
import { translateValidation } from "./translate.validation";

const translateText = catchAsync(async (req: Request, res: Response) => {
    const parsed = translateValidation.translateText.parse(req.body);
    const result = await translateService.translateText(parsed);

    sendResponse(res, {
        httpStatusCode: status.OK,
        success: true,
        message: "Text translated successfully",
        data: result,
    });
});

export const translateController = {
    translateText,
};
