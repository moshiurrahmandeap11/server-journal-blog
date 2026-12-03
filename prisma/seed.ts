import { ArticleCategory, HeroSlot, PrismaClient, Role, SportType, UserStatus } from "@prisma/client";
import bcrypt from "bcryptjs";
import { env } from "../src/app/config/env";

const prisma = new PrismaClient();

const ADMIN_EMAIL = env.ADMIN_EMAIL.trim().toLowerCase();
const ADMIN_USERNAME = env.ADMIN_USERNAME.trim().toLowerCase();
const ADMIN_PASSWORD = env.ADMIN_PASSWORD;
const ADMIN_NAME = env.ADMIN_NAME.trim();

const INITIAL_HERO_IMAGES: Array<{
    slot: HeroSlot;
    imageUrl: string;
    alt: string;
    order: number;
}> = [
    {
        slot: HeroSlot.left,
        imageUrl: "https://images.unsplash.com/photo-1522778119026-d647f0596c20?fm=jpg&q=80&w=1600&auto=format&fit=crop",
        alt: "Football stadium",
        order: 0,
    },
    {
        slot: HeroSlot.left,
        imageUrl: "https://images.unsplash.com/photo-1489944440615-453fc2b6a9a9?fm=jpg&q=80&w=1600&auto=format&fit=crop",
        alt: "Night football stadium",
        order: 1,
    },
    {
        slot: HeroSlot.left,
        imageUrl: "https://images.unsplash.com/photo-1570498839593-e565b39455fc?fm=jpg&q=80&w=1600&auto=format&fit=crop",
        alt: "Football pitch",
        order: 2,
    },
    {
        slot: HeroSlot.topRight,
        imageUrl: "https://images.unsplash.com/photo-1780087585348-681c2bee2634?fm=jpg&q=80&w=1400&auto=format&fit=crop",
        alt: "Clay court tennis stadium at night",
        order: 0,
    },
    {
        slot: HeroSlot.topRight,
        imageUrl: "https://images.unsplash.com/photo-1554068865-24cecd4e34b8?fm=jpg&q=80&w=1400&auto=format&fit=crop",
        alt: "Tennis player serving on clay court",
        order: 1,
    },
    {
        slot: HeroSlot.topRight,
        imageUrl: "https://images.unsplash.com/photo-1787445126412-154e0ba1dca7?fm=jpg&q=80&w=1400&auto=format&fit=crop",
        alt: "Tennis player serving on blue court",
        order: 2,
    },
    {
        slot: HeroSlot.bottomLeft,
        imageUrl: "https://images.unsplash.com/photo-1546519638-68e109498ffc?fm=jpg&q=80&w=1200&auto=format&fit=crop",
        alt: "Basketball",
        order: 0,
    },
    {
        slot: HeroSlot.bottomLeft,
        imageUrl: "https://images.unsplash.com/photo-1765924705648-9a0731ac5202?fm=jpg&q=80&w=1200&auto=format&fit=crop",
        alt: "Indoor basketball arena",
        order: 1,
    },
    {
        slot: HeroSlot.bottomLeft,
        imageUrl: "https://images.unsplash.com/photo-1628779238951-be2c9f2a59f4?fm=jpg&q=80&w=1200&auto=format&fit=crop",
        alt: "Basketball hoop",
        order: 2,
    },
    {
        slot: HeroSlot.bottomRight,
        imageUrl: "https://images.unsplash.com/photo-1502904550040-7534597429ae?fm=jpg&q=80&w=1200&auto=format&fit=crop",
        alt: "Track sprinters",
        order: 0,
    },
    {
        slot: HeroSlot.bottomRight,
        imageUrl: "https://images.unsplash.com/photo-1474546652694-a33dd8161d66?fm=jpg&q=80&w=1200&auto=format&fit=crop",
        alt: "Running track lanes",
        order: 1,
    },
    {
        slot: HeroSlot.bottomRight,
        imageUrl: "https://images.unsplash.com/photo-1549896869-ca27eeffe4fb?fm=jpg&q=80&w=1200&auto=format&fit=crop",
        alt: "Athletics track markings",
        order: 2,
    },
];

async function seedAdmin() {
    const existingAdmin = await prisma.user.findFirst({
        where: {
            OR: [{ email: ADMIN_EMAIL }, { username: ADMIN_USERNAME }],
        },
    });

    const hashedPassword = await bcrypt.hash(ADMIN_PASSWORD, 12);

    if (existingAdmin) {
        const updated = await prisma.user.update({
            where: { id: existingAdmin.id },
            data: {
                role: Role.admin,
                status: UserStatus.ACTIVE,
                isDeleted: false,
            },
        });
        console.log(`Admin already exists (${existingAdmin.email}). Verified role=admin & status=ACTIVE.`);
        return;
    }

    const admin = await prisma.user.create({
        data: {
            name: ADMIN_NAME,
            username: ADMIN_USERNAME,
            email: ADMIN_EMAIL,
            password: hashedPassword,
            role: Role.admin,
            status: UserStatus.ACTIVE,
        },
        select: {
            id: true,
            name: true,
            username: true,
            email: true,
            role: true,
        },
    });

    console.log("Seeded admin user:", admin);
}

async function seedHeroImages() {
    const existingCount = await prisma.heroImage.count();
    if (existingCount > 0) {
        console.log(`Hero images already seeded (${existingCount} items).`);
        return;
    }

    await prisma.heroImage.createMany({
        data: INITIAL_HERO_IMAGES,
    });
    console.log(`Seeded ${INITIAL_HERO_IMAGES.length} hero images.`);
}

async function main() {
    await seedAdmin();
    await seedHeroImages();
}

main()
    .catch((error) => {
        console.error("Failed to seed database:", error);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
