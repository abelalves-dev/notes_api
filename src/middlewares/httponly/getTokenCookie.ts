import { parse } from "cookie";
import type { Request } from "express";

import { ACCESS_TOKEN_COOKIE } from "./InterfaceToken";

export function getTokenCookie(req: Request): string | undefined {
    const header = req.headers.cookie;

    if (!header) return undefined;

    return parse(header)[ACCESS_TOKEN_COOKIE];
}
