import status from "http-status";
import AppError from "../../errorHelpers/AppError";
import { prisma } from "../../lib/prisma";

const subscribe = async (email: string, locale: string) => {
    const normalized = email.trim().toLowerCase();

    const existing = await prisma.newsletterSubscriber.findUnique({
        where: { email: normalized },
    });

    if (existing) {
        return { subscriber: existing, alreadySubscribed: true };
    }

    const subscriber = await prisma.newsletterSubscriber.create({
        data: {
            email: normalized,
            locale,
        },
    });

    return { subscriber, alreadySubscribed: false };
};

