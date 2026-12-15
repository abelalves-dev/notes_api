import { env } from "@config/env";
import { sign } from "jsonwebtoken";

export const MFA_SETUP_PURPOSE = "mfa-setup";
export const MFA_SETUP_EXPIRES_IN = "10m";

export interface MfaSetupClaims {
    id: string;
}

export function encodeMfaSetupToken({ id }: MfaSetupClaims): string {
    return sign({ id, purpose: MFA_SETUP_PURPOSE }, env.jwt.secret, {
        expiresIn: MFA_SETUP_EXPIRES_IN,
    });
}
