import { HeroSlot } from "@prisma/client";
import { z } from "zod";

const slotParam = z.object({
    slot: z.nativeEnum(HeroSlot),
});

export const heroValidation = {
    slotParam,
};
