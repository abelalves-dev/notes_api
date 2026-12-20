import { parse } from "cookie";
import type { Request } from "express";

import { REFRESH_TOKEN_COOKIE } from "./InterfaceToken";

export function getRefreshTokenCookie(req: Request): string | undefined {
    const header = req.headers.cookie;

    if (!header) return undefined;

    return parse(header)[REFRESH_TOKEN_COOKIE];
}
