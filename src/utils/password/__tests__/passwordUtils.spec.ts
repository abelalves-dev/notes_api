import { comparePassword, hashPassword } from "../passwordUtils";

jest.mock("@config/env", () => ({
    env: { passwd: { salt: 4 } },
}));

describe("passwordUtils", () => {
    describe("hashPassword", () => {
        it("hashes the password with bcrypt using the configured salt rounds", async () => {
            const hashed = await hashPassword("secret123");

            expect(hashed).not.toBe("secret123");
            expect(hashed).toMatch(/^\$2[aby]\$04\$/);
        });

        it("generates a different hash for the same password", async () => {
            const first = await hashPassword("secret123");
            const second = await hashPassword("secret123");

            expect(first).not.toBe(second);
        });

        it("produces a hash that matches the original password", async () => {
            const hashed = await hashPassword("secret123");

            await expect(comparePassword(hashed, "secret123")).resolves.toBe(true);
        });
    });

    describe("comparePassword", () => {
        it("returns true when the password matches the hash", async () => {
            const hashed = await hashPassword("secret123");

            await expect(comparePassword(hashed, "secret123")).resolves.toBe(true);
        });

        it("returns false when the password does not match the hash", async () => {
            const hashed = await hashPassword("secret123");

            await expect(comparePassword(hashed, "wrong-password")).resolves.toBe(false);
        });

        it("is case sensitive", async () => {
            const hashed = await hashPassword("Secret123");

            await expect(comparePassword(hashed, "secret123")).resolves.toBe(false);
        });

        it("returns false when the hash is invalid", async () => {
            await expect(comparePassword("not-a-hash", "secret123")).resolves.toBe(false);
        });

        it("returns false when the password is empty", async () => {
            const hashed = await hashPassword("secret123");

            await expect(comparePassword(hashed, "")).resolves.toBe(false);
        });
    });
});
