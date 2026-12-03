import status from "http-status";
import { ZodError } from "zod";
import { TErrorResponse, TErrorSources } from "../interfaces/error.interface";

export const handleZodError = (err: ZodError): TErrorResponse => {
    const statusCode = status.BAD_REQUEST;
    const message = "Validation Error";
    const errorSources: TErrorSources[] = err.issues.map((issue) => ({
        path: issue.path.join(".") || "body",
        message: issue.message,
    }));

    return {
        success: false,
        message,
        errorSources,
        statusCode,
    };
};
