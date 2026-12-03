import { z } from "zod";

const register = z.object({
    name: z.string().trim().min(2, "Name must be at least 2 characters").max(80, "Name is too long"),
    username: z
        .string()
        .trim()
        .toLowerCase()
        .min(3, "Username must be at least 3 characters")
        .max(30, "Username must be at most 30 characters")
        .regex(/^[a-z0-9_.-]+$/, "Username can only contain lowercase letters, numbers, underscores, dots, and hyphens"),
    email: z.string().trim().toLowerCase().email("Invalid email address"),
    password: z.string().min(6, "Password must be at least 6 characters").max(100, "Password is too long"),
    bio: z.string().trim().max(300, "Bio must be at most 300 characters").optional(),
