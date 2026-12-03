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

    let message = "Database request error";
    let errorPath = error.code;

    switch (error.code) {
        case "P2002": {
            const fields = Array.isArray(target) ? target.join(", ") : (target ?? "field");
            message = `A record with this ${fields} already exists`;
            errorPath = String(fields);
            break;
        }
        case "P2025":
            message = modelName ? `${modelName} record not found` : "The requested record was not found";
            break;
        case "P2023":
            message = "Invalid ID format provided";
            break;
        case "P2024":
            message = "Database connection timed out. Please try again";
            break;
        default: {
            message = error.message
                .replace(/Invalid `.*?` invocation:?\s*/i, "")
                .split("\n")
                .map((l) => l.trim())
                .find((l) => l.length > 5) ?? "A database error occurred";
        }
    }

    const errorSources: TErrorSources[] = [{ path: errorPath, message }];

    return {
        success: false,
        statusCode,
        message,
        errorSources,
    };
};

export const handlePrismaClientValidationError = (error: Prisma.PrismaClientValidationError): TErrorResponse => {
    const lines = error.message
        .replace(/Invalid `.*?` invocation:?\s*/i, "")
        .split("\n")
        .map((l) => l.trim())
        .filter((l) => l.length > 0);

    const fieldMatch = error.message.match(/Argument `(\w+)`/i);
    const fieldName = fieldMatch ? fieldMatch[1] : "field";
    const mainMessage = lines.find((l) => !l.includes("Argument") && !l.includes("→") && l.length > 10)
        ?? lines[0]
        ?? "Invalid data provided for this operation";

    return {
        success: false,
        statusCode: status.BAD_REQUEST,
        message: "Validation failed — check the data you submitted",
        errorSources: [{ path: fieldName, message: mainMessage }],
    };
};
