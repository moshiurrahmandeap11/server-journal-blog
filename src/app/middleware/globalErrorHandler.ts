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

    let statusCode: number = status.INTERNAL_SERVER_ERROR;
    let message = "Internal Server Error";
    let errorSources: TErrorSources[] = [];
    let stack: string | undefined;

    if (err instanceof Prisma.PrismaClientKnownRequestError) {
        const simplified = handlePrismaClientKnownRequestError(err);
        statusCode = simplified.statusCode ?? status.BAD_REQUEST;
        message = simplified.message;
        errorSources = simplified.errorSources;
        stack = err.stack;
    } else if (err instanceof Prisma.PrismaClientValidationError) {
        const simplified = handlePrismaClientValidationError(err);
        statusCode = simplified.statusCode ?? status.BAD_REQUEST;
        message = simplified.message;
        errorSources = simplified.errorSources;
        stack = err.stack;
    } else if (err instanceof ZodError) {
        const simplified = handleZodError(err);
        statusCode = simplified.statusCode ?? status.BAD_REQUEST;
        message = simplified.message;
        errorSources = simplified.errorSources;
        stack = err.stack;
    } else if (err instanceof MulterError) {
        statusCode = status.BAD_REQUEST;
        message = err.code === "LIMIT_FILE_SIZE" ? "Uploaded file exceeds maximum size limit" : err.message;
        errorSources = [{ path: err.field || "file", message }];
        stack = err.stack;
    } else if (err instanceof AppError) {
        statusCode = err.statusCode;
        message = err.message;
        errorSources = [{ path: "", message: err.message }];
        stack = err.stack;
    } else if (err instanceof Error) {
        message = err.message;
        errorSources = [{ path: "", message: err.message }];
        stack = err.stack;
    }

    const errorResponse: TErrorResponse = {
        success: false,
        message,
        errorSources,
        stack: env.NODE_ENV === "development" ? stack : undefined,
    };

    res.status(statusCode).json(errorResponse);
};
