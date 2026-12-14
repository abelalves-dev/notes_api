import { env } from "@config/env";
import type { CookieOptions } from "express";

const isProduction = (): boolean => env.nodeEnv === "production";

/**
 * Options shared by setTokenCookie and clearTokenCookie.
 * They must match, otherwise the browser refuses to clear the cookie.
 */
export function tokenCookieOptions(): CookieOptions {
    return {
        httpOnly: true,
        secure: isProduction(),
        // "lax" works for same-site clients (e.g. localhost ports); cross-site requires "none" + secure.
        sameSite: isProduction() ? "none" : "lax",
        path: "/",
    };
}
