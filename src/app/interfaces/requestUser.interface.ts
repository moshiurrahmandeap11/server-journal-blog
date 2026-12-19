import { Role } from "@prisma/client";

export interface IRequestUserCustomRole {
    id: string;
    slug: string;
    name: string;
    permissions: string[];
}

export interface IRequestUser {
    userId: string;
    username: string;
    email: string;
    name: string;
    role: Role;
    customRole?: IRequestUserCustomRole | null;
    permissions?: string[];
}
