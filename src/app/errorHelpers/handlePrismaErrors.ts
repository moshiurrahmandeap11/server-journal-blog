import { Prisma } from "@prisma/client";
import status from "http-status";
import { TErrorResponse, TErrorSources } from "../interfaces/error.interface";

const getStatusCodeFromPrismaError = (errorCode: string): number => {
    if (errorCode === "P2002") return status.CONFLICT;
    if (["P2025", "P2001", "P2015", "P2018"].includes(errorCode)) return status.NOT_FOUND;
    if (["P1000", "P6002"].includes(errorCode)) return status.UNAUTHORIZED;
    if (["P1010", "P6010"].includes(errorCode)) return status.FORBIDDEN;
    if (["P1008", "P2004", "P6004"].includes(errorCode)) return status.GATEWAY_TIMEOUT;
    if (errorCode.startsWith("P1") || ["P2024", "P2037"].includes(errorCode)) return status.SERVICE_UNAVAILABLE;
    if (errorCode.startsWith("P2")) return status.BAD_REQUEST;
    return status.INTERNAL_SERVER_ERROR;
};

export const handlePrismaClientKnownRequestError = (error: Prisma.PrismaClientKnownRequestError): TErrorResponse => {
    const statusCode = getStatusCodeFromPrismaError(error.code);
    const meta = error.meta as Record<string, unknown> | undefined;
    const modelName = meta?.modelName as string | undefined;
    const target = meta?.target as string[] | string | undefined;
