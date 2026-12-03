import { LogoType } from "@prisma/client";
import { z } from "zod";

const optionalUrl = z
    .string()
    .trim()
    .max(300)
    .optional()
    .transform((v) => (v && v.length > 0 ? v : null))
    .refine(
        (val) => {
            if (!val) return true;
            try {
                const parsed = new URL(val);
                return parsed.protocol === "http:" || parsed.protocol === "https:";
            } catch {
                return false;
            }
        },
        { message: "Social links must start with http:// or https://" }
    );

const optionalText = (max: number) =>
    z
        .string()
        .trim()
        .max(max)
        .optional()
        .transform((v) => (v && v.length > 0 ? v : null));

const updateSettings = z.object({
    logoType: z.nativeEnum(LogoType).default(LogoType.TEXT),
    logoText: z.string().trim().min(1, "Brand logo text is required").max(80),
    logoTextRu: optionalText(80),
    tagline: z.string().trim().min(1, "Tagline is required").max(120),
    taglineRu: optionalText(120),
    footerDescription: optionalText(320),
    footerDescriptionRu: optionalText(320),
    copyrightText: z.string().trim().min(1, "Copyright text is required").max(160),
    copyrightTextRu: optionalText(160),
    footerWordmark: z.string().trim().min(1, "Footer wordmark is required").max(60),
    newsletterTitle: z.string().trim().min(1, "Newsletter title is required").max(100),
    newsletterTitleRu: optionalText(100),
    newsletterSubtitle: z.string().trim().min(1, "Newsletter subtitle is required").max(220),
    newsletterSubtitleRu: optionalText(220),
    githubUrl: optionalUrl,
    linkedinUrl: optionalUrl,
    twitterUrl: optionalUrl,
    facebookUrl: optionalUrl,
    instagramUrl: optionalUrl,
    youtubeUrl: optionalUrl,
    websiteUrl: optionalUrl,
    removeLogoImage: z
        .union([z.boolean(), z.string().transform((v) => v === "true")])
        .optional(),
    removeFavicon: z
        .union([z.boolean(), z.string().transform((v) => v === "true")])
        .optional(),
});

export type UpdateSettingsInput = z.infer<typeof updateSettings>;

export const settingsValidation = {
    updateSettings,
};
