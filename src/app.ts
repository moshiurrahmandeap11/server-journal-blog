import cookieParser from "cookie-parser";
import cors from "cors";
import express, { Application, Request, Response } from "express";
import status from "http-status";
import AppError from "./app/errorHelpers/AppError";
import { env } from "./app/config/env";
import { globalErrorHandler } from "./app/middleware/globalErrorHandler";
import { notFound } from "./app/middleware/notFound";
import { IndexRoutes } from "./app/routes";

const app: Application = express();

const allowedOrigins = env.ALLOWED_ORIGIN
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);

