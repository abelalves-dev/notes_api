import { USER_NOT_AUTHORIZED } from "@config/constatns";
import { env } from "@config/env";
import { isUUID } from "class-validator";
import { type JwtPayload, verify } from "jsonwebtoken";

import { type RefreshTokenClaims } from "./encodeRefreshToken";

function toClaims(payload: string | JwtPayload): RefreshTokenClaims | null {
    if (typeof payload === "string") return null;

    const { id, familyId } = payload as Record<string, unknown>;

    if (typeof id !== "string" || !isUUID(id, "4")) return null;
    if (typeof familyId !== "string" || !isUUID(familyId, "4")) return null;

    return { id, familyId };
}

export function decodeRefreshToken(token?: string): RefreshTokenClaims {
    if (!token) throw new Error(USER_NOT_AUTHORIZED);

    try {
        const payload = verify(token, env.jwt.refreshSecret);
        const claims = toClaims(payload);

        if (!claims) throw new Error(USER_NOT_AUTHORIZED);

        return claims;
    } catch {
        throw new Error(USER_NOT_AUTHORIZED);
    }
}
