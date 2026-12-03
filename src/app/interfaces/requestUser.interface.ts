import { Role } from "@prisma/client";

export interface IRequestUser {
    userId: string;
    username: string;
    email: string;
    name: string;
    role: Role;
}
