import cookieParser from "cookie-parser";
import cors from "cors";
import express, { Application, Request, Response } from "express";
import status from "http-status";
import AppError from "./app/errorHelpers/AppError";
import { env } from "./app/config/env";
import { globalErrorHandler } from "./app/middleware/globalErrorHandler";
import { notFound } from "./app/middleware/notFound";
import { apiLimiter } from "./app/middleware/rateLimiter";
import { IndexRoutes } from "./app/routes";

const app: Application = express();
app.set("trust proxy", 1);

const allowedOrigins = env.ALLOWED_ORIGIN
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);

app.use(
    cors({
        origin: (origin, callback) => {
            if (!origin || allowedOrigins.includes(origin)) {
                return callback(null, true);
            }
            callback(new AppError(status.FORBIDDEN, `CORS policy: Origin ${origin} not allowed`));
        },
        credentials: true,
        methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
        allowedHeaders: ["Content-Type", "Authorization", "X-Requested-With", "Accept", "Origin"],
    })
);

app.use(cookieParser());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use("/api/v1", apiLimiter, IndexRoutes);

app.get("/", (_req: Request, res: Response) => {
    res.status(200).json({
        success: true,
        message: "Journal Blog API server is running!",
    });
});

app.use(globalErrorHandler);
app.use(notFound);

export default app;
