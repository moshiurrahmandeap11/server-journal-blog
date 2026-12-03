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

