import { NextFunction, Request, Response } from "express";
import { AnyZodObject, ZodEffects } from "zod";

export const validateRequest = (zodSchema: AnyZodObject | ZodEffects<AnyZodObject>) => {
    return async (req: Request, _res: Response, next: NextFunction) => {
        try {
            if (req.body?.data && typeof req.body.data === "string") {
                req.body = JSON.parse(req.body.data);
            }

            const parsedData = await zodSchema.parseAsync(req.body);
            req.body = parsedData;
            next();
        } catch (error) {
            next(error);
        }
    };
};
