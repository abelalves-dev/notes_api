import { USER_NOT_AUTHORIZED } from "@config/constatns";
import { sign } from "jsonwebtoken";

import { decodeRefreshToken } from "../decodeRefreshToken";
import { encodeRefreshToken } from "../encodeRefreshToken";

jest.mock("@config/env", () => ({
    env: {
        jwt: {
            secret: "access-secret",
            expiresIn: 3600,
            refreshSecret: "refresh-secret",
            refreshExpiresIn: 604800,
        },
    },
}));

const USER_ID = "f47ac10b-58cc-4372-a567-0e02b2c3d479";
const FAMILY_ID = "9b2f8a1e-3c4d-4e5f-8a9b-0c1d2e3f4a5b";

describe("encodeRefreshToken / decodeRefreshToken", () => {
    it("round-trips the claims", () => {
        const token = encodeRefreshToken({ id: USER_ID, familyId: FAMILY_ID });

        expect(decodeRefreshToken(token)).toEqual({ id: USER_ID, familyId: FAMILY_ID });
    });

    it("is signed with the refresh secret, not the access secret", () => {
        const token = encodeRefreshToken({ id: USER_ID, familyId: FAMILY_ID });

        expect(() => decodeRefreshToken(token)).not.toThrow();
        expect(token.split(".")).toHaveLength(3);
    });

    it("rejects a missing token", () => {
        expect(() => decodeRefreshToken()).toThrow(USER_NOT_AUTHORIZED);
    });

    it("rejects a malformed token", () => {
        expect(() => decodeRefreshToken("not-a-token")).toThrow(USER_NOT_AUTHORIZED);
    });

    it("rejects a token signed with another secret", () => {
        const token = sign({ id: USER_ID, familyId: FAMILY_ID }, "another-secret");

        expect(() => decodeRefreshToken(token)).toThrow(USER_NOT_AUTHORIZED);
    });

    it("rejects an expired token", () => {
        const token = sign({ id: USER_ID, familyId: FAMILY_ID }, "refresh-secret", {
            expiresIn: -1,
        });

        expect(() => decodeRefreshToken(token)).toThrow(USER_NOT_AUTHORIZED);
    });

    it("rejects claims with an invalid user id", () => {
        const token = sign({ id: "not-a-uuid", familyId: FAMILY_ID }, "refresh-secret");

        expect(() => decodeRefreshToken(token)).toThrow(USER_NOT_AUTHORIZED);
    });
});
