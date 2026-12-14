import { env } from "@config/env";
import type { Response } from "express";

import { ACCESS_TOKEN_COOKIE } from "./InterfaceToken";
import { tokenCookieOptions } from "./tokenCookieOptions";

export function setTokenCookie(res: Response, token: string): void {
    res.cookie(ACCESS_TOKEN_COOKIE, token, {
        ...tokenCookieOptions(),
        maxAge: env.jwt.expiresIn * 1000,
    });
}
