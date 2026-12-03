import { Role, UserStatus } from "@prisma/client";
import { NextFunction, Request, Response } from "express";
import status from "http-status";
import AppError from "../errorHelpers/AppError";
import { env } from "../config/env";
import { IRequestUser } from "../interfaces/requestUser.interface";
import { prisma } from "../lib/prisma";
import { CookieUtils } from "../utils/cookie";
import { jwtUtils } from "../utils/jwt";

export const checkAuth = (...allowedRoles: Role[]) => {
    return async (req: Request, _res: Response, next: NextFunction) => {
        try {
            const accessToken = CookieUtils.getCookie(req, "accessToken");

            if (!accessToken) {
                throw new AppError(status.UNAUTHORIZED, "Unauthorized access! Please log in.");
            }

            const verified = jwtUtils.verifyToken(accessToken, env.ACCESS_TOKEN_SECRET);

