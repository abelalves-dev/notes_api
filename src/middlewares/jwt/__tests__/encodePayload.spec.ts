import { env } from "@config/env";
import { UserType } from "@utils/enums/userType";
import { decode, verify } from "jsonwebtoken";

import { type NoteContext } from "../../context/NoteContext";
import { decodeToken } from "../decodeToken";
import { encodePayload } from "../encodePayload";

jest.mock("@config/env", () => ({
    env: { jwt: { secret: "test-secret", expiresIn: 3600 } },
}));

const context: NoteContext = {
    id: "f47ac10b-58cc-4372-a567-0e02b2c3d479",
    fullName: "John Doe",
    typeUser: UserType.BASIC,
};

describe("encodePayload", () => {
    it("returns a signed JWT string", () => {
        const token = encodePayload(context);

        expect(typeof token).toBe("string");
        expect(token.split(".")).toHaveLength(3);
    });

    it("encodes the payload using the configured secret", () => {
        const token = encodePayload(context);

        expect(verify(token, env.jwt.secret)).toMatchObject(context);
    });

    it("round-trips with decodeToken", () => {
        const token = encodePayload(context);

        expect(decodeToken(token)).toEqual(context);
    });

    it.each(Object.values(UserType))("preserves the user type %s", (typeUser) => {
        const token = encodePayload({ ...context, typeUser });

        expect(decodeToken(token)).toEqual({ ...context, typeUser });
    });

    it("does not accept a token signed with another secret", () => {
        const token = encodePayload(context);

        expect(() => verify(token, "another-secret")).toThrow();
    });

    it("expires the token in the configured duration", () => {
        const token = encodePayload(context);

        const payload = decode(token) as { exp: number; iat: number };

        expect(payload.exp - payload.iat).toBe(3600);
    });
});
