import { parse } from "cookie";
import type { Request } from "express";

import { type InterfaceToken } from "./InterfaceToken";

const COOKIE_NAME: keyof InterfaceToken = "accessToken";

export function getTokenCookie(req: Request): string | undefined {
    const header = req.headers.cookie;

    if (!header) return undefined;

    return parse(header)[COOKIE_NAME];
}
