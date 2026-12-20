import { env } from "@config/env";
import { TOTP } from "otpauth";

import { type MfaVerifyOptions } from "./InterfaceMfa";

function normalize(value: string): string {
    return value.replace(/\s+/g, "");
}

export function verifyMfa({ codeMfa, secret, window = 1 }: MfaVerifyOptions): boolean {
    const normalizedCode = normalize(codeMfa);
    const normalizedSecret = normalize(secret);

    if (!normalizedCode || !normalizedSecret) return false;

    try {
        const delta = TOTP.validate({
            token: normalizedCode,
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
