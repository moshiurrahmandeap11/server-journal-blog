import { z } from "zod";

const translateText = z
    .object({
        text: z.string().trim().min(1, "Text to translate is required").max(25000),
        sourceLang: z.enum(["en", "ru"]),
        targetLang: z.enum(["en", "ru"]),
        format: z.enum(["text", "html"]).default("text"),
    })
    .refine((data) => data.sourceLang !== data.targetLang, {
        message: "Source and target languages must be different",
        path: ["targetLang"],
    });

export const translateValidation = {
    translateText,
};
