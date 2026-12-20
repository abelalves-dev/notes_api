import { USER_NOT_AUTHORIZED } from "@config/constatns";
import { decode, sign } from "jsonwebtoken";

import { decodeMfaSetupToken } from "../decodeMfaSetupToken";
import { encodeMfaSetupToken, MFA_SETUP_PURPOSE } from "../encodeMfaSetupToken";

jest.mock("@config/env", () => ({
    env: { jwt: { secret: "test-secret" } },
}));

const ID = "f47ac10b-58cc-4372-a567-0e02b2c3d479";

describe("MFA setup token", () => {
    it("round-trips the user id", () => {
        const token = encodeMfaSetupToken({ id: ID });

        expect(decodeMfaSetupToken(token)).toBe(ID);
    });

    it("signs the token with the mfa-setup purpose", () => {
        const token = encodeMfaSetupToken({ id: ID });
        const payload = decode(token);

        expect(payload).toEqual(expect.objectContaining({ id: ID, purpose: MFA_SETUP_PURPOSE }));
    });

    it.each([undefined, "", "not-a-token", "a.b.c"])(
        "throws for a missing or malformed token (%s)",
        (token) => {
            expect(() => decodeMfaSetupToken(token)).toThrow(USER_NOT_AUTHORIZED);
        },
    );

    it("throws when the signature does not match the secret", () => {
        const token = sign({ id: ID, purpose: MFA_SETUP_PURPOSE }, "another-secret");

        expect(() => decodeMfaSetupToken(token)).toThrow(USER_NOT_AUTHORIZED);
    });

    it("throws when the token is expired", () => {
        const token = sign({ id: ID, purpose: MFA_SETUP_PURPOSE }, "test-secret", {
            expiresIn: -1,
        });

        expect(() => decodeMfaSetupToken(token)).toThrow(USER_NOT_AUTHORIZED);
    });

    it("throws when the payload is not an object", () => {
        const token = sign("plain-string", "test-secret");

        expect(() => decodeMfaSetupToken(token)).toThrow(USER_NOT_AUTHORIZED);
    });

    it.each([
        ["id is undefined", { purpose: MFA_SETUP_PURPOSE }],
        ["id is empty", { id: "", purpose: MFA_SETUP_PURPOSE }],
        ["id is not a UUID", { id: "not-a-uuid", purpose: MFA_SETUP_PURPOSE }],
        [
            "id is a UUID v1",
            { id: "f47ac10b-58cc-1372-a567-0e02b2c3d479", purpose: MFA_SETUP_PURPOSE },
        ],
        ["purpose is missing", { id: ID }],
        ["purpose is wrong", { id: ID, purpose: "access" }],
    ])("throws when %s", (_scenario, payload) => {
        const token = sign(payload, "test-secret");

        expect(() => decodeMfaSetupToken(token)).toThrow(USER_NOT_AUTHORIZED);
    });
});
