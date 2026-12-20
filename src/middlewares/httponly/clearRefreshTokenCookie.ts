import type { Response } from "express";

import { REFRESH_TOKEN_COOKIE } from "./InterfaceToken";
import { tokenCookieOptions } from "./tokenCookieOptions";

export function clearRefreshTokenCookie(res: Response): void {
    res.clearCookie(REFRESH_TOKEN_COOKIE, tokenCookieOptions());
}
