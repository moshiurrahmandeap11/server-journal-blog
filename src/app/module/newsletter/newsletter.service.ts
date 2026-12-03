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

const listSubscribers = async () => {
    return prisma.newsletterSubscriber.findMany({
        orderBy: { createdAt: "desc" },
    });
};

const removeSubscriber = async (id: string) => {
    const existing = await prisma.newsletterSubscriber.findUnique({
        where: { id },
    });

    if (!existing) {
        throw new AppError(status.NOT_FOUND, "Subscriber not found");
    }

    await prisma.newsletterSubscriber.delete({ where: { id } });
    return { deletedId: id };
};

export const newsletterService = {
    subscribe,
    listSubscribers,
    removeSubscriber,
};
