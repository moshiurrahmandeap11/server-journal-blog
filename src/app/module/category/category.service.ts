import { CategoryType } from "@prisma/client";
import status from "http-status";
import AppError from "../../errorHelpers/AppError";
import { prisma } from "../../lib/prisma";

const DEFAULT_CATEGORIES: Array<{
    slug: string;
    name: string;
    nameRu: string;
    type: CategoryType;
    order: number;
}> = [
    { slug: "FOOTBALL", name: "Football", nameRu: "Футбол", type: CategoryType.SPORT, order: 0 },
    { slug: "TENNIS", name: "Tennis", nameRu: "Теннис", type: CategoryType.SPORT, order: 1 },
    { slug: "BASKETBALL", name: "Basketball", nameRu: "Баскетбол", type: CategoryType.SPORT, order: 2 },
    { slug: "ATHLETICS", name: "Athletics", nameRu: "Лёгкая атлетика", type: CategoryType.SPORT, order: 3 },
    { slug: "MATCH_REPORT", name: "Match Report", nameRu: "Отчёт о матче", type: CategoryType.ARTICLE, order: 0 },
    { slug: "TACTICAL", name: "Tactical", nameRu: "Тактика", type: CategoryType.ARTICLE, order: 1 },
    { slug: "PROFILE", name: "Profile", nameRu: "Профиль", type: CategoryType.ARTICLE, order: 2 },
    { slug: "COLUMN", name: "Column", nameRu: "Колонка", type: CategoryType.ARTICLE, order: 3 },
];

const normalizeSlug = (input: string) =>
    input
        .trim()
        .toUpperCase()
        .replace(/[^A-Z0-9]+/g, "_")
        .replace(/^_+|_+$/g, "")
        .slice(0, 48) || `CAT_${Date.now()}`;

let seedPromise: Promise<void> | null = null;

const ensureDefaultCategories = async () => {
    const count = await prisma.category.count();
    if (count > 0) return;

    if (!seedPromise) {
        seedPromise = (async () => {
            try {
                for (const item of DEFAULT_CATEGORIES) {
                    await prisma.category.upsert({
                        where: { slug: item.slug },
                        update: {},
                        create: item,
                    });
                }
            } finally {
                seedPromise = null;
            }
        })();
    }

    await seedPromise;
};

const getCategories = async (type?: CategoryType) => {
    await ensureDefaultCategories();
    return prisma.category.findMany({
        where: type ? { type } : undefined,
        orderBy: [{ type: "asc" }, { order: "asc" }, { createdAt: "asc" }],
    });
};

const ensureCategoryExists = async (slug: string, type: CategoryType) => {
    await ensureDefaultCategories();
    const category = await prisma.category.findFirst({
        where: { slug, type },
    });
    if (!category) {
        throw new AppError(status.BAD_REQUEST, `Invalid ${type.toLowerCase()} category: ${slug}`);
    }
    return category;
};

const createCategory = async (payload: {
    name: string;
    nameRu?: string;
    slug?: string;
    type: CategoryType;
    order?: number;
}) => {
    await ensureDefaultCategories();

    const baseSlug = normalizeSlug(payload.slug || payload.name);
    let slug = baseSlug;
    const existing = await prisma.category.findUnique({ where: { slug } });
    if (existing) {
        if (payload.slug) {
            throw new AppError(status.CONFLICT, `Category slug "${slug}" already exists`);
        }
        slug = `${baseSlug}_${Date.now().toString().slice(-4)}`;
    }

    let order = payload.order;
    if (order === undefined) {
        const maxOrder = await prisma.category.aggregate({
            where: { type: payload.type },
            _max: { order: true },
        });
        order = (maxOrder._max.order ?? -1) + 1;
    }

    return prisma.category.create({
        data: {
            slug,
            name: payload.name,
            nameRu: payload.nameRu || undefined,
            type: payload.type,
            order,
        },
    });
};

const updateCategory = async (
    id: string,
    payload: { name?: string; nameRu?: string; order?: number }
) => {
    const existing = await prisma.category.findUnique({ where: { id } });
    if (!existing) {
        throw new AppError(status.NOT_FOUND, "Category not found");
    }

    return prisma.category.update({
        where: { id },
        data: {
            ...(payload.name !== undefined ? { name: payload.name } : {}),
            ...(payload.nameRu !== undefined ? { nameRu: payload.nameRu || null } : {}),
            ...(payload.order !== undefined ? { order: payload.order } : {}),
        },
    });
};

const deleteCategory = async (id: string) => {
    const existing = await prisma.category.findUnique({ where: { id } });
    if (!existing) {
        throw new AppError(status.NOT_FOUND, "Category not found");
    }

    if (existing.type === CategoryType.SPORT) {
        const [articlesCount, photosCount, videosCount] = await Promise.all([
            prisma.article.count({ where: { sport: existing.slug } }),
            prisma.photoEssay.count({ where: { sport: existing.slug } }),
            prisma.videoDispatch.count({ where: { sport: existing.slug } }),
        ]);
        const total = articlesCount + photosCount + videosCount;
        if (total > 0) {
            throw new AppError(
                status.CONFLICT,
                `Cannot delete "${existing.name}" because it is used by ${total} item(s)`
            );
        }
    } else {
        const articlesCount = await prisma.article.count({ where: { category: existing.slug } });
        if (articlesCount > 0) {
            throw new AppError(
                status.CONFLICT,
                `Cannot delete "${existing.name}" because it is used by ${articlesCount} article(s)`
            );
        }
    }

    await prisma.category.delete({ where: { id } });
    return { id };
};

export const categoryService = {
    getCategories,
    ensureCategoryExists,
    createCategory,
    updateCategory,
    deleteCategory,
};
