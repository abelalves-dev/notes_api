import { env } from "@config/env";
import { TOTP } from "otpauth";

import { type MfaVerifyOptions } from "./InterfaceMfa";

function normalize(value: string): string {
    return value.replace(/\s+/g, "");
}

export function verifyMfa({ token, secret, window = 1 }: MfaVerifyOptions): boolean {
    const normalizedToken = normalize(token);
    const normalizedSecret = normalize(secret);

    if (!normalizedToken || !normalizedSecret) return false;

    try {
        const delta = TOTP.validate({
            token: normalizedToken,
            secret: normalizedSecret,
            algorithm: env.mfa.algorithm,
            digits: env.mfa.digits,
            period: env.mfa.period,
            window,
        });

        return delta !== null;
    } catch {
        return false;
    }
}
