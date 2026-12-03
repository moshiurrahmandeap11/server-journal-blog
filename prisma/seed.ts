import { HeroSlot, PrismaClient, Role, UserStatus } from "@prisma/client";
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
