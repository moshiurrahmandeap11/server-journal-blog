import { NextFunction, Request, Response } from "express";

/**
 * Sets public CDN/browser Cache-Control headers on read-only endpoints.
 * Uses s-maxage + stale-while-revalidate for Vercel Edge caching.
 */
export function cacheControl(sMaxAgeSeconds = 60, staleWhileRevalidateSeconds = 300) {
    return (_req: Request, res: Response, next: NextFunction) => {
        res.setHeader(
            "Cache-Control",
            `public, max-age=0, s-maxage=${sMaxAgeSeconds}, stale-while-revalidate=${staleWhileRevalidateSeconds}`
        );
        next();
    };
}
