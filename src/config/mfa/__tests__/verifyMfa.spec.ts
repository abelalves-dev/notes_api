import { env } from "@config/env";
import { Secret, TOTP } from "otpauth";

import { verifyMfa } from "../verifyMfa";

jest.mock("@config/env", () => ({
    env: { mfa: { digits: 8, period: 60, algorithm: "SHA256" } },
}));

const secret = new Secret({ size: 20 }).base32;

interface TokenOptions {
    algorithm?: string;
    digits?: number;
    period?: number;
    timestamp?: number;
}

function generateToken(options: TokenOptions = {}): string {
    const totp = new TOTP({
        secret: Secret.fromBase32(secret),
        algorithm: options.algorithm ?? env.mfa.algorithm,
        digits: options.digits ?? env.mfa.digits,
        period: options.period ?? env.mfa.period,
    });

    return totp.generate({ timestamp: options.timestamp });
}

describe("verifyMfa", () => {
    it("returns true for a valid token", () => {
        expect(verifyMfa({ token: generateToken(), secret })).toBe(true);
    });

    it("ignores spaces in the token and in the secret", () => {
        const token = generateToken();
        const spacedToken = `${token.slice(0, 4)} ${token.slice(4)}`;
        const spacedSecret = `${secret.slice(0, 8)} ${secret.slice(8)}`;

        expect(verifyMfa({ token: spacedToken, secret: spacedSecret })).toBe(true);
    });

    it("accepts a token from the previous period by default", () => {
        const token = generateToken({ timestamp: Date.now() - env.mfa.period * 1000 });

        expect(verifyMfa({ token, secret })).toBe(true);
    });

    it("rejects a token from the previous period when the window is 0", () => {
        const token = generateToken({ timestamp: Date.now() - env.mfa.period * 1000 });

        expect(verifyMfa({ token, secret, window: 0 })).toBe(false);
    });

    it("rejects a token outside the window", () => {
        const token = generateToken({ timestamp: Date.now() - env.mfa.period * 5 * 1000 });

        expect(verifyMfa({ token, secret })).toBe(false);
    });

    it("rejects a wrong token", () => {
        const token = generateToken();
        const wrongToken = `${token[0] === "0" ? "1" : "0"}${token.slice(1)}`;

        expect(verifyMfa({ token: wrongToken, secret })).toBe(false);
    });

    it("rejects a token generated with another algorithm", () => {
        const token = generateToken({ algorithm: "SHA1" });

        expect(verifyMfa({ token, secret })).toBe(false);
    });

    it("rejects a token generated with another number of digits", () => {
        const token = generateToken({ digits: 6 });

        expect(verifyMfa({ token, secret })).toBe(false);
    });

    it.each(["", "   "])("rejects an empty token (%p)", (token) => {
        expect(verifyMfa({ token, secret })).toBe(false);
    });

    it("rejects an empty secret", () => {
        expect(verifyMfa({ token: generateToken(), secret: "" })).toBe(false);
    });

    it("rejects an invalid secret", () => {
        expect(verifyMfa({ token: generateToken(), secret: "not-base32!!" })).toBe(false);
    });
});
