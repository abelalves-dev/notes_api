import { env } from "@config/env";
import type { Response } from "express";

import { type InterfaceToken } from "./InterfaceToken";

const COOKIE_NAME: keyof InterfaceToken = "accessToken";

export function setTokenCookie(res: Response, token: string): void {
    const isProduction = env.nodeEnv === "production";

    res.cookie(COOKIE_NAME, token, {
        httpOnly: true,
        secure: isProduction,
        // "lax" works for same-site clients (e.g. localhost ports); cross-site requires "none" + secure.
        sameSite: isProduction ? "none" : "lax",
        path: "/",
        maxAge: env.jwt.expiresIn * 1000,
    });
}
