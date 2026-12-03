import { ISafeUser } from "./auth.interface";

interface IRotatedTokenEntry {
    accessToken: string;
    refreshToken: string;
    user: ISafeUser;
    expiresAt: number;
}

const refreshLocks = new Map<string, Promise<void>>();
const rotatedTokens = new Map<string, IRotatedTokenEntry>();
const ROTATED_TOKEN_TTL_MS = 2_000;

export const acquireRefreshLock = async (refreshTokenHash: string): Promise<() => void> => {
    const existing = refreshLocks.get(refreshTokenHash);
    if (existing) {
        await existing;
        return acquireRefreshLock(refreshTokenHash);
    }

    let release!: () => void;
    const lockPromise = new Promise<void>((resolve) => {
        release = () => {
            refreshLocks.delete(refreshTokenHash);
            resolve();
        };
    });

    refreshLocks.set(refreshTokenHash, lockPromise);
    return release;
};

export const getRotatedToken = (oldRefreshTokenHash: string): Omit<IRotatedTokenEntry, "expiresAt"> | null => {
    const entry = rotatedTokens.get(oldRefreshTokenHash);
    if (!entry) return null;

    if (Date.now() > entry.expiresAt) {
        rotatedTokens.delete(oldRefreshTokenHash);
        return null;
    }

    return {
        accessToken: entry.accessToken,
        refreshToken: entry.refreshToken,
        user: entry.user,
    };
};

export const storeRotatedToken = (
    oldRefreshTokenHash: string,
    accessToken: string,
    refreshToken: string,
    user: ISafeUser
) => {
    rotatedTokens.set(oldRefreshTokenHash, {
        accessToken,
        refreshToken,
        user,
        expiresAt: Date.now() + ROTATED_TOKEN_TTL_MS,
    });

    if (rotatedTokens.size > 100) {
        const now = Date.now();
        for (const [key, value] of rotatedTokens.entries()) {
            if (now > value.expiresAt) {
                rotatedTokens.delete(key);
            }
        }
    }
};
