import { HeroSlot } from "@prisma/client";
import { Request, Response } from "express";
import status from "http-status";
import { catchAsync } from "../../shared/catchAsync";
import { sendResponse } from "../../shared/sendResponse";
import { heroService } from "./hero.service";
import { heroValidation } from "./hero.validation";

const getHeroImages = catchAsync(async (_req: Request, res: Response) => {
    const slots = await heroService.getHeroImages();

    sendResponse(res, {
        httpStatusCode: status.OK,
        success: true,
        message: "Hero images fetched successfully",
        data: { slots },
    });
});

const uploadHeroImages = catchAsync(async (req: Request, res: Response) => {
    const { slot } = heroValidation.slotParam.parse(req.params);
    const uploadedFields = req.files as
        | {
              media?: Express.Multer.File[];
              images?: Express.Multer.File[];
          }
        | Express.Multer.File[]
        | undefined;
    const files = Array.isArray(uploadedFields)
        ? uploadedFields
        : [...(uploadedFields?.media ?? []), ...(uploadedFields?.images ?? [])];
    const alt = typeof req.body?.alt === "string" ? req.body.alt : "";

    const images = await heroService.uploadHeroImages(slot as HeroSlot, files, alt);

    sendResponse(res, {
        httpStatusCode: status.CREATED,
        success: true,
        message: "Hero images uploaded successfully",
        data: { images },
    });
});

const deleteHeroImage = catchAsync(async (req: Request, res: Response) => {
    const id = String(req.params.id);
    const result = await heroService.deleteHeroImage(id);

    sendResponse(res, {
        httpStatusCode: status.OK,
        success: true,
        message: "Hero image deleted successfully",
        data: result,
    });
});

export const heroController = {
    getHeroImages,
    uploadHeroImages,
    deleteHeroImage,
};
