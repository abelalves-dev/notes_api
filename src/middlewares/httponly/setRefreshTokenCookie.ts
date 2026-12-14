import { env } from "@config/env";
import type { Response } from "express";

import { REFRESH_TOKEN_COOKIE } from "./InterfaceToken";
import { tokenCookieOptions } from "./tokenCookieOptions";

export function setRefreshTokenCookie(res: Response, token: string): void {
    res.cookie(REFRESH_TOKEN_COOKIE, token, {
        ...tokenCookieOptions(),
        maxAge: env.jwt.refreshExpiresIn * 1000,
    });
}
