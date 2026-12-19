import { Role, UserStatus } from "@prisma/client";
import { IRequestUserCustomRole } from "../../interfaces/requestUser.interface";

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
    customRole: IRequestUserCustomRole | null;
    permissions: string[];
    canAccessAdmin: boolean;
    createdAt: Date;
    updatedAt: Date;
}
