import { prisma } from "../../lib/prisma";
import { cloudinaryUtils } from "../../utils/cloudinary";
import { UpdateSettingsInput } from "./settings.validation";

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
    logoFile?: Express.Multer.File
) => {
    const current = await getSettings();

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
            "image"
        );
        if (current.logoImagePublicId) {
            await cloudinaryUtils
                .deleteFromCloudinary(current.logoImagePublicId, "image")
                .catch(() => undefined);
        }
        nextImageUrl = uploaded.secure_url;
        nextImagePublicId = uploaded.public_id;
    }

    return prisma.siteSettings.update({
        where: { id: current.id },
        data: {
            logoType: payload.logoType,
            logoText: payload.logoText,
            logoTextRu: payload.logoTextRu ?? null,
            logoImageUrl: nextImageUrl,
            logoImagePublicId: nextImagePublicId,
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
