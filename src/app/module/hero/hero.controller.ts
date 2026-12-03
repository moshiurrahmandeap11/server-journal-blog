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
    const files = req.files as Express.Multer.File[] | undefined;
    const alt = typeof req.body?.alt === "string" ? req.body.alt : "";

    const images = await heroService.uploadHeroImages(slot as HeroSlot, files, alt);

