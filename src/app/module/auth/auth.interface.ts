import { Role, UserStatus } from "@prisma/client";

export interface IAuthMeta {
    ipAddress?: string;
    userAgent?: string;
}

export interface IRegisterPayload {
    name: string;
    username: string;
    email: string;
    password: string;
    bio?: string;
    avatar?: string;
}

export interface ILoginPayload {
    identifier?: string;
    email?: string;
    username?: string;
    password: string;
