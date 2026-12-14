import { env } from "@config/env";
import { sign } from "jsonwebtoken";

export interface RefreshTokenClaims {
    id: string;
    familyId: string;
}

export function encodeRefreshToken({ id, familyId }: RefreshTokenClaims): string {
    return sign({ id, familyId }, env.jwt.refreshSecret, {
        expiresIn: env.jwt.refreshExpiresIn,
    });
}
