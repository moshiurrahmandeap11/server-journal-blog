/* eslint-disable @typescript-eslint/no-unused-vars */
import { Prisma } from "@prisma/client";
import { NextFunction, Request, Response } from "express";
import status from "http-status";
import { MulterError } from "multer";
import { ZodError } from "zod";
import { env } from "../config/env";
import AppError from "../errorHelpers/AppError";
import {
    handlePrismaClientKnownRequestError,
    handlePrismaClientValidationError,
} from "../errorHelpers/handlePrismaErrors";
import { handleZodError } from "../errorHelpers/handleZodError";
import { TErrorResponse, TErrorSources } from "../interfaces/error.interface";

export const globalErrorHandler = (
    err: unknown,
    _req: Request,
    res: Response,
    _next: NextFunction
) => {
    if (env.NODE_ENV === "development") {
        console.error("GlobalErrorHandler:", err);
    }

