import { HeroMediaType, HeroSlot } from "@prisma/client";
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
            mediaType: true,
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
        throw new AppError(status.BAD_REQUEST, "At least one image or video file is required");
    }

    const currentMax = await prisma.heroImage.aggregate({
        where: { slot },
        _max: { order: true },
    });
    const baseOrder = (currentMax._max.order ?? -1) + 1;

    const uploadedResults = await Promise.all(
        files.map(async (file) => {
            const isVideo = file.mimetype.startsWith("video/");
            const uploaded = await cloudinaryUtils.uploadBufferToCloudinary(
                file.buffer,
                `hero/${slot}`,
                isVideo ? "video" : "image",
                isVideo ? undefined : { mimetype: file.mimetype }
            );
            return {
                mediaType: isVideo ? HeroMediaType.VIDEO : HeroMediaType.IMAGE,
                uploaded,
            };
        })
    );

    const created = await prisma.$transaction(
        uploadedResults.map(({ mediaType, uploaded }, index) =>
            prisma.heroImage.create({
                data: {
                    slot,
                    mediaType,
                    imageUrl: uploaded.secure_url,
                    publicId: uploaded.public_id,
                    alt:
                        alt.trim() ||
                        `${slot} ${mediaType === HeroMediaType.VIDEO ? "video" : "image"}`,
                    order: baseOrder + index,
                },
                select: {
                    id: true,
                    slot: true,
                    mediaType: true,
                    imageUrl: true,
                    alt: true,
                    order: true,
                    createdAt: true,
                },
            })
        )
    );

    return created;
};

const deleteHeroImage = async (id: string) => {
    const existing = await prisma.heroImage.findUnique({
        where: { id },
    });

    if (!existing) {
        throw new AppError(status.NOT_FOUND, "Hero media item not found");
    }

    await prisma.heroImage.delete({
        where: { id },
    });

    const publicId =
        existing.publicId ||
        cloudinaryUtils.extractPublicIdFromUrl(existing.imageUrl);

    if (publicId) {
        const [heroRefs, photoRefs] = await Promise.all([
            prisma.heroImage.count({ where: { publicId } }),
            prisma.photoEssay.count({ where: { publicId } }),
        ]);

        if (heroRefs === 0 && photoRefs === 0) {
            await cloudinaryUtils
                .deleteFromCloudinary(
                    publicId,
                    existing.mediaType === HeroMediaType.VIDEO ? "video" : "image"
                )
                .catch(() => undefined);
        }
    }

    return { id };
};

export const heroService = {
    getHeroImages,
    uploadHeroImages,
    deleteHeroImage,
};
