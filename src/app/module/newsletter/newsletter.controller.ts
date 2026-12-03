import { Request, Response } from "express";
import status from "http-status";
import { catchAsync } from "../../shared/catchAsync";
import { sendResponse } from "../../shared/sendResponse";
import { newsletterService } from "./newsletter.service";
import { newsletterValidation } from "./newsletter.validation";

const subscribe = catchAsync(async (req: Request, res: Response) => {
    const parsed = newsletterValidation.subscribe.parse(req.body);
    const result = await newsletterService.subscribe(parsed.email, parsed.locale);

    sendResponse(res, {
        httpStatusCode: result.alreadySubscribed ? status.OK : status.CREATED,
        success: true,
        message: result.alreadySubscribed
            ? "Email is already subscribed"
            : "Subscribed to newsletter",
        data: result,
    });
});

const listSubscribers = catchAsync(async (_req: Request, res: Response) => {
    const subscribers = await newsletterService.listSubscribers();

    sendResponse(res, {
        httpStatusCode: status.OK,
        success: true,
        message: "Subscribers fetched successfully",
        data: { subscribers },
    });
});

const removeSubscriber = catchAsync(async (req: Request, res: Response) => {
    const result = await newsletterService.removeSubscriber(String(req.params.id));

    sendResponse(res, {
        httpStatusCode: status.OK,
        success: true,
        message: "Subscriber removed successfully",
        data: result,
    });
});

export const newsletterController = {
    subscribe,
    listSubscribers,
    removeSubscriber,
};
