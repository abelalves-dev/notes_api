import { env } from "@config/env";
import { Secret, TOTP } from "otpauth";

import { type MfaSecret } from "./InterfaceMfa";

export const MFA_ISSUER = "Notes API";

export function generateMfa(
    label: string,
    issuer: string = MFA_ISSUER,
    existingSecret?: string,
): MfaSecret {
    if (!label.trim()) {
        throw new Error("MFA label is required.");
    }

    const normalizedSecret = existingSecret?.replace(/\s+/g, "");

    if (existingSecret && !normalizedSecret) {
        throw new Error("MFA secret is required.");
    }

    const secret = normalizedSecret
        ? Secret.fromBase32(normalizedSecret)
        : new Secret({ size: 20 });
    const totp = new TOTP({
        issuer,
        label,
        secret,
        algorithm: env.mfa.algorithm,
        digits: env.mfa.digits,
        period: env.mfa.period,
    });

    return {
        secret: secret.base32,
        uri: totp.toString(),
    };
}
