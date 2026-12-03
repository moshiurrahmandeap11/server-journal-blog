import crypto from "crypto";
import { CookieOptions, Response } from "express";
import { JwtPayload, SignOptions } from "jsonwebtoken";
import { env } from "../config/env";
import { CookieUtils } from "./cookie";
import { jwtUtils } from "./jwt";

export const ms = (timeStr: string): number => {
    const match = timeStr.match(/^([0-9]+)(ms|s|m|h|d)$/);
    if (!match) {
        throw new Error(`Invalid time format: "${timeStr}". Expected format like "15m", "1h", "7d".`);
    }

    const value = parseInt(match[1], 10);
    const unit = match[2];

    switch (unit) {
        case "ms":
            return value;
        case "s":
            return value * 1000;
        case "m":
            return value * 60 * 1000;
        case "h":
