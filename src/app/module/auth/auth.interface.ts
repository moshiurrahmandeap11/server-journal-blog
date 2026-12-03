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
}

export interface IChangePasswordPayload {
    currentPassword: string;
    newPassword: string;
}

export interface ISafeUser {
    id: string;
    name: string;
    username: string;
    email: string;
    role: Role;
    status: UserStatus;
    avatar: string | null;
    bio: string | null;
    createdAt: Date;
    updatedAt: Date;
}
