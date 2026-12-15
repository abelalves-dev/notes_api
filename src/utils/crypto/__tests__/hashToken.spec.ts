import { hashToken } from "../hashToken";

describe("hashToken", () => {
    it("hashes the token with sha256 as hex", () => {
        expect(hashToken("token-value")).toMatch(/^[a-f0-9]{64}$/);
    });

    it("is deterministic", () => {
        expect(hashToken("token-value")).toBe(hashToken("token-value"));
    });

    it("produces different hashes for different tokens", () => {
        expect(hashToken("token-a")).not.toBe(hashToken("token-b"));
    });
});
