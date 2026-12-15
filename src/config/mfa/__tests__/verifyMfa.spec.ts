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
    it("returns true for a valid code", () => {
        expect(verifyMfa({ codeMfa: generateToken(), secret })).toBe(true);
    });

    it("ignores spaces in the code and in the secret", () => {
        const codeMfa = generateToken();
        const spacedCode = `${codeMfa.slice(0, 4)} ${codeMfa.slice(4)}`;
        const spacedSecret = `${secret.slice(0, 8)} ${secret.slice(8)}`;

        expect(verifyMfa({ codeMfa: spacedCode, secret: spacedSecret })).toBe(true);
    });

    it("accepts a code from the previous period by default", () => {
        const codeMfa = generateToken({ timestamp: Date.now() - env.mfa.period * 1000 });

        expect(verifyMfa({ codeMfa, secret })).toBe(true);
    });

    it("rejects a code from the previous period when the window is 0", () => {
        const codeMfa = generateToken({ timestamp: Date.now() - env.mfa.period * 1000 });

        expect(verifyMfa({ codeMfa, secret, window: 0 })).toBe(false);
    });

    it("rejects a code outside the window", () => {
        const codeMfa = generateToken({ timestamp: Date.now() - env.mfa.period * 5 * 1000 });

        expect(verifyMfa({ codeMfa, secret })).toBe(false);
    });

    it("rejects a wrong code", () => {
        const codeMfa = generateToken();
        const wrongCode = `${codeMfa[0] === "0" ? "1" : "0"}${codeMfa.slice(1)}`;

        expect(verifyMfa({ codeMfa: wrongCode, secret })).toBe(false);
    });

    it("rejects a code generated with another algorithm", () => {
        expect(verifyMfa({ codeMfa: generateToken({ algorithm: "SHA1" }), secret })).toBe(false);
    });

    it("rejects a code generated with another number of digits", () => {
        expect(verifyMfa({ codeMfa: generateToken({ digits: 6 }), secret })).toBe(false);
    });

    it.each(["", "   "])("rejects an empty code (%p)", (codeMfa) => {
        expect(verifyMfa({ codeMfa, secret })).toBe(false);
    });

    it("rejects an empty secret", () => {
        expect(verifyMfa({ codeMfa: generateToken(), secret: "" })).toBe(false);
    });

    it("rejects an invalid secret", () => {
        expect(verifyMfa({ codeMfa: generateToken(), secret: "not-base32!!" })).toBe(false);
    });
});
