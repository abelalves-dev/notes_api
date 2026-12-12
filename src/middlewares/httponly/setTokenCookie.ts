import { env } from "@config/env";
import type { Response } from "express";

import { type InterfaceToken } from "./InterfaceToken";

const COOKIE_NAME: keyof InterfaceToken = "accessToken";

export function setTokenCookie(res: Response, token: string): void {
    res.cookie(COOKIE_NAME, token, {
        httpOnly: true,
        secure: env.nodeEnv === "production",
        sameSite: "lax",
        path: "/",
    });
}
