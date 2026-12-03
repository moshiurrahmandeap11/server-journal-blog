import jwt, { JwtPayload, SignOptions } from "jsonwebtoken";

const createToken = (payload: JwtPayload, secret: string, options: SignOptions): string => {
    return jwt.sign(payload, secret, options);
};

const verifyToken = (token: string, secret: string) => {
    try {
        const decoded = jwt.verify(token, secret) as JwtPayload;
        return {
            success: true as const,
            data: decoded,
        };
    } catch (error) {
        return {
            success: false as const,
            message: error instanceof Error ? error.message : "Invalid token",
            error,
        };
    }
};

export const jwtUtils = {
    createToken,
    verifyToken,
};
