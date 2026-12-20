import { generateMfa, MFA_ISSUER } from "../generateMfa";

jest.mock("@config/env", () => ({
    env: { mfa: { digits: 8, period: 60, algorithm: "SHA256" } },
}));

describe("generateMfa", () => {
    it("generates a base32 secret with 20 bytes", () => {
        const { secret } = generateMfa("john@example.com");

        expect(secret).toMatch(/^[A-Z2-7]{32}$/);
    });

    it("returns a URI with the issuer, label, secret and env settings", () => {
        const { secret, uri } = generateMfa("john@example.com");

        expect(uri.startsWith("otpauth://totp/Notes%20API:john%40example.com?")).toBe(true);

        const params = new URL(uri).searchParams;

        expect(params.get("secret")).toBe(secret);
        expect(params.get("issuer")).toBe(MFA_ISSUER);
        expect(params.get("algorithm")).toBe("SHA256");
        expect(params.get("digits")).toBe("8");
        expect(params.get("period")).toBe("60");
    });

    it("uses a custom issuer", () => {
        const { uri } = generateMfa("john@example.com", "Acme");

        expect(uri.startsWith("otpauth://totp/Acme:john%40example.com?")).toBe(true);
        expect(new URL(uri).searchParams.get("issuer")).toBe("Acme");
    });

    it("encodes labels with special characters", () => {
        const { uri } = generateMfa("john+doe@example.com");

        expect(uri).toContain("Notes%20API:john%2Bdoe%40example.com");
    });

    it("generates a different secret on every call", () => {
        const first = generateMfa("john@example.com");
        const second = generateMfa("john@example.com");

        expect(first.secret).not.toBe(second.secret);
        expect(first.uri).not.toBe(second.uri);
    });

    it("reuses an existing secret so a pending QR code stays valid", () => {
        const existing = generateMfa("john@example.com");
        const reused = generateMfa("john@example.com", MFA_ISSUER, existing.secret);

        expect(reused).toEqual(existing);
    });

    it("ignores spaces in an existing secret", () => {
        const existing = generateMfa("john@example.com");
        const spaced = `${existing.secret.slice(0, 8)} ${existing.secret.slice(8)}`;

        expect(generateMfa("john@example.com", MFA_ISSUER, spaced)).toEqual(existing);
    });

    it("rejects a whitespace-only existing secret", () => {
        expect(() => generateMfa("john@example.com", MFA_ISSUER, "   ")).toThrow(
            "MFA secret is required.",
        );
    });

    it.each(["", "   "])("rejects an empty label (%p)", (label) => {
        expect(() => generateMfa(label)).toThrow("MFA label is required.");
    });
});
