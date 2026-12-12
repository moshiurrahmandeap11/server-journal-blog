import status from "http-status";
import AppError from "../../errorHelpers/AppError";
import { prisma } from "../../lib/prisma";
import { cloudinaryUtils } from "../../utils/cloudinary";
import { UpdateSettingsInput } from "./settings.validation";

function isValidIcoBuffer(buffer: Buffer, originalName: string): boolean {
    if (!originalName.toLowerCase().endsWith(".ico")) return false;
    return (
        buffer.length >= 4 &&
        buffer[0] === 0x00 &&
        buffer[1] === 0x00 &&
        buffer[2] === 0x01 &&
        buffer[3] === 0x00
    );
}

const DEFAULT_SETTINGS_DATA = {
    logoType: "TEXT" as const,
    logoText: "The Touchline",
    logoTextRu: "The Touchline",
    tagline: "Sports Journal",
    taglineRu: "Спортивный журнал",
    footerDescription: "Field reports, photo essays, and sideline dispatches.",
    footerDescriptionRu: "Репортажи с поля, фотоистории и видео с бровки.",
    copyrightText: "2026 The Touchline | All rights reserved",
    copyrightTextRu: "2026 The Touchline | Все права защищены",
    footerWordmark: "The Touchline",
    newsletterTitle: "Field Dispatch",
    newsletterTitleRu: "Рассылка",
    newsletterSubtitle: "Get new match reports and sideline dispatches.",
    newsletterSubtitleRu: "Получайте новые отчёты о матчах и репортажи.",
};

const getSettings = async () => {
    const existing = await prisma.siteSettings.findFirst();
    if (existing) return existing;

    return prisma.siteSettings.create({
        data: DEFAULT_SETTINGS_DATA,
    });
};

const updateSettings = async (
    payload: UpdateSettingsInput,
    files?: {
        logoImage?: Express.Multer.File;
        favicon?: Express.Multer.File;
    }
) => {
    const current = await getSettings();
    const logoFile = files?.logoImage;
    const faviconFile = files?.favicon;

    if (faviconFile && !isValidIcoBuffer(faviconFile.buffer, faviconFile.originalname)) {
        throw new AppError(
            status.BAD_REQUEST,
            "Only .ico format is supported for favicon"
        );
    }

    let nextImageUrl = current.logoImageUrl;
    let nextImagePublicId = current.logoImagePublicId;

    if (payload.removeLogoImage && current.logoImagePublicId) {
        await cloudinaryUtils
            .deleteFromCloudinary(current.logoImagePublicId, "image")
            .catch(() => undefined);
        nextImageUrl = null;
        nextImagePublicId = null;
    } else if (payload.removeLogoImage) {
        nextImageUrl = null;
        nextImagePublicId = null;
    }

    if (logoFile) {
        const uploaded = await cloudinaryUtils.uploadBufferToCloudinary(
            logoFile.buffer,
            "settings",
            "image",
            { mimetype: logoFile.mimetype }
        );
        if (current.logoImagePublicId) {
            await cloudinaryUtils
                .deleteFromCloudinary(current.logoImagePublicId, "image")
                .catch(() => undefined);
        }
        nextImageUrl = uploaded.secure_url;
        nextImagePublicId = uploaded.public_id;
    }

    let nextFaviconUrl = current.faviconUrl;
    let nextFaviconPublicId = current.faviconPublicId;

    if (payload.removeFavicon && current.faviconPublicId) {
        await cloudinaryUtils
            .deleteFromCloudinary(current.faviconPublicId, "image")
            .catch(() => undefined);
        nextFaviconUrl = null;
        nextFaviconPublicId = null;
    } else if (payload.removeFavicon) {
        nextFaviconUrl = null;
        nextFaviconPublicId = null;
    }

    if (faviconFile) {
        const uploadedFavicon = await cloudinaryUtils.uploadBufferToCloudinary(
            faviconFile.buffer,
            "settings/favicon",
            "image"
        );
        if (current.faviconPublicId) {
            await cloudinaryUtils
                .deleteFromCloudinary(current.faviconPublicId, "image")
                .catch(() => undefined);
        }
        nextFaviconUrl = uploadedFavicon.secure_url;
        nextFaviconPublicId = uploadedFavicon.public_id;
    }

    return prisma.siteSettings.update({
        where: { id: current.id },
        data: {
            logoType: payload.logoType,
            logoText: payload.logoText,
            logoTextRu: payload.logoTextRu ?? null,
            logoImageUrl: nextImageUrl,
            logoImagePublicId: nextImagePublicId,
            faviconUrl: nextFaviconUrl,
            faviconPublicId: nextFaviconPublicId,
            tagline: payload.tagline,
            taglineRu: payload.taglineRu ?? null,
            footerDescription: payload.footerDescription ?? null,
            footerDescriptionRu: payload.footerDescriptionRu ?? null,
            copyrightText: payload.copyrightText,
            copyrightTextRu: payload.copyrightTextRu ?? null,
            footerWordmark: payload.footerWordmark,
            newsletterTitle: payload.newsletterTitle,
            newsletterTitleRu: payload.newsletterTitleRu ?? null,
            newsletterSubtitle: payload.newsletterSubtitle,
            newsletterSubtitleRu: payload.newsletterSubtitleRu ?? null,
            githubUrl: payload.githubUrl ?? null,
            linkedinUrl: payload.linkedinUrl ?? null,
            twitterUrl: payload.twitterUrl ?? null,
            facebookUrl: payload.facebookUrl ?? null,
            instagramUrl: payload.instagramUrl ?? null,
            youtubeUrl: payload.youtubeUrl ?? null,
            websiteUrl: payload.websiteUrl ?? null,
        },
    });
};

export const settingsService = {
    getSettings,
    updateSettings,
};
