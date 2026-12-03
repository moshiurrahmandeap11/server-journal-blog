import { z } from "zod";

const subscribe = z.object({
    email: z.string().trim().email("Please enter a valid email address").max(160),
    locale: z.enum(["en", "ru"]).default("en"),
});

export const newsletterValidation = {
    subscribe,
};
