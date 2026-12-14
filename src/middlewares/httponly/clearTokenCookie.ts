import type { Response } from "express";

import { ACCESS_TOKEN_COOKIE } from "./InterfaceToken";
import { tokenCookieOptions } from "./tokenCookieOptions";

export function clearTokenCookie(res: Response): void {
    res.clearCookie(ACCESS_TOKEN_COOKIE, tokenCookieOptions());
}
