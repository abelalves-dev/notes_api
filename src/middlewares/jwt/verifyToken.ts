import { USER_NOT_AUTHORIZED } from "@config/constatns";
import { env } from "@config/env";
import { verify } from "jsonwebtoken";

export async function verifyToken(token?: string): Promise<void> {
    if (!token) throw new Error(USER_NOT_AUTHORIZED);

    try {
        verify(token, env.jwt.secret);
    } catch {
        throw new Error(USER_NOT_AUTHORIZED);
    }
}
