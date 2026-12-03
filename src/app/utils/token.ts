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
            return value * 60 * 60 * 1000;
        case "d":
            return value * 24 * 60 * 60 * 1000;
        default:
            return value;
    }
};

const getBaseCookieOptions = (): CookieOptions => {
    const isProduction = env.NODE_ENV === "production";
    return {
        httpOnly: true,
        secure: isProduction,
        sameSite: isProduction ? "none" : "lax",
        path: "/",
        ...(env.COOKIE_DOMAIN ? { domain: env.COOKIE_DOMAIN } : {}),
    };
};

const getAccessToken = (payload: JwtPayload): string => {
    return jwtUtils.createToken(payload, env.ACCESS_TOKEN_SECRET, {
        expiresIn: env.ACCESS_TOKEN_EXPIRES_IN,
    } as SignOptions);
};

const getRefreshToken = (payload: JwtPayload): string => {
    return jwtUtils.createToken(
        { ...payload, jti: crypto.randomUUID() },
        env.REFRESH_TOKEN_SECRET,
        { expiresIn: env.REFRESH_TOKEN_EXPIRES_IN } as SignOptions
    );
};

const setAccessTokenCookie = (res: Response, token: string) => {
    CookieUtils.setCookie(res, "accessToken", token, {
        ...getBaseCookieOptions(),
        maxAge: ms(env.ACCESS_TOKEN_EXPIRES_IN),
    });
};

const setRefreshTokenCookie = (res: Response, token: string) => {
    CookieUtils.setCookie(res, "refreshToken", token, {
        ...getBaseCookieOptions(),
        maxAge: ms(env.REFRESH_TOKEN_EXPIRES_IN),
    });
};

const clearAuthCookies = (res: Response) => {
    const baseOptions = getBaseCookieOptions();
    CookieUtils.clearCookie(res, "accessToken", baseOptions);
    CookieUtils.clearCookie(res, "refreshToken", baseOptions);
};

const hashToken = (token: string): string => {
    return crypto.createHash("sha256").update(token).digest("hex");
};

const getExpiresAtFromDuration = (duration: string): Date => {
    return new Date(Date.now() + ms(duration));
};

export const tokenUtils = {
    getAccessToken,
    getRefreshToken,
    setAccessTokenCookie,
    setRefreshTokenCookie,
    clearAuthCookies,
    hashToken,
    getExpiresAtFromDuration,
};
