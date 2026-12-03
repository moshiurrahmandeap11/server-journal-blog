import { HeroSlot } from "@prisma/client";
import status from "http-status";
import AppError from "../../errorHelpers/AppError";
import { prisma } from "../../lib/prisma";
import { cloudinaryUtils } from "../../utils/cloudinary";

const getHeroImages = async () => {
    const items = await prisma.heroImage.findMany({
        orderBy: [{ order: "asc" }, { createdAt: "asc" }],
        select: {
            id: true,
            slot: true,
            imageUrl: true,
            alt: true,
            order: true,
            createdAt: true,
        },
    });

    return {
        left: items.filter((item) => item.slot === HeroSlot.left),
        topRight: items.filter((item) => item.slot === HeroSlot.topRight),
        bottomLeft: items.filter((item) => item.slot === HeroSlot.bottomLeft),
        bottomRight: items.filter((item) => item.slot === HeroSlot.bottomRight),
    };
};

const uploadHeroImages = async (
    slot: HeroSlot,
    files: Express.Multer.File[] | undefined,
    alt = ""
) => {
    if (!files || files.length === 0) {
        throw new AppError(status.BAD_REQUEST, "At least one image file is required");
    }
