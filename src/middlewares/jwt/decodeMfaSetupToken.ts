import { USER_NOT_AUTHORIZED } from "@config/constatns";
import { env } from "@config/env";
import { isUUID } from "class-validator";
import { type JwtPayload, verify } from "jsonwebtoken";

import { MFA_SETUP_PURPOSE } from "./encodeMfaSetupToken";

export function decodeMfaSetupToken(token?: string): string {
    if (!token) throw new Error(USER_NOT_AUTHORIZED);

    try {
        const payload = verify(token, env.jwt.secret);

        if (typeof payload === "string") throw new Error(USER_NOT_AUTHORIZED);

        const { id, purpose } = payload as JwtPayload & Record<string, unknown>;

        if (typeof id !== "string" || !isUUID(id, "4")) throw new Error(USER_NOT_AUTHORIZED);
        if (purpose !== MFA_SETUP_PURPOSE) throw new Error(USER_NOT_AUTHORIZED);

        return id;
    } catch {
        throw new Error(USER_NOT_AUTHORIZED);
    }
}
