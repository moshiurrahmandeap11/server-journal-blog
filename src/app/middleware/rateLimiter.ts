import rateLimit from "express-rate-limit";

interface LimiterOptions {
    windowMs: number;
    limit: number;
    message: string;
}

/** Create a JSON rate limiter skipping CORS preflight OPTIONS requests. */
function createRateLimiter({ windowMs, limit, message }: LimiterOptions) {
    return rateLimit({
        windowMs,
        limit,
        standardHeaders: true,
        legacyHeaders: false,
        skip: (req) => req.method === "OPTIONS",
        handler: (req, res) => {
            const resetTime = (req as { rateLimit?: { resetTime?: Date } }).rateLimit?.resetTime;
            const retryAfterSeconds = resetTime
                ? Math.max(1, Math.ceil((resetTime.getTime() - Date.now()) / 1000))
                : Math.ceil(windowMs / 1000);
            res.setHeader("Retry-After", String(retryAfterSeconds));
            res.status(429).json({
                success: false,
                message,
                retryAfterSeconds,
            });
        },
    });
}

const FIFTEEN_MINUTES = 15 * 60 * 1000;

export const apiLimiter = createRateLimiter({
    windowMs: FIFTEEN_MINUTES,
    limit: 300,
    message: "Too many requests from this IP, please try again shortly.",
});

export const authLimiter = createRateLimiter({
    windowMs: FIFTEEN_MINUTES,
    limit: 15,
    message: "Too many authentication attempts, please wait 15 minutes and try again.",
});

export const publicWriteLimiter = createRateLimiter({
    windowMs: FIFTEEN_MINUTES,
    limit: 30,
    message: "Too many submissions, please wait a few minutes before trying again.",
});

export const translateLimiter = createRateLimiter({
    windowMs: FIFTEEN_MINUTES,
    limit: 60,
    message: "Too many translation requests, please wait a few minutes and try again.",
});
