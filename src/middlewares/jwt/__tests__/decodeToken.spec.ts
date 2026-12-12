import { USER_NOT_AUTHORIZED } from "@config/constatns";
import { UserType } from "@utils/enums/userType";
import { sign } from "jsonwebtoken";

import { type NoteContext } from "../../context/NoteContext";
import { decodeToken } from "../decodeToken";

jest.mock("@config/env", () => ({
    env: { jwt: { secret: "test-secret" } },
}));

const context: NoteContext = {
    id: "f47ac10b-58cc-4372-a567-0e02b2c3d479",
    fullName: "John Doe",
    typeUser: UserType.BASIC,
};

const signToken = (payload: object, secret = "test-secret"): string => sign(payload, secret);

describe("decodeToken", () => {
    it("decodes a valid token into a NoteContext", () => {
        const token = signToken(context);

        expect(decodeToken(token)).toEqual(context);
    });

    it.each(Object.values(UserType))("accepts the user type %s", (typeUser) => {
        const token = signToken({ ...context, typeUser });

        expect(decodeToken(token)).toEqual({ ...context, typeUser });
    });

    it("ignores extra claims", () => {
        const token = signToken({ ...context, isAdmin: true });

        expect(decodeToken(token)).toEqual(context);
    });

    it.each([undefined, "", "not-a-token", "a.b.c"])(
        "throws when the token is missing or malformed (%s)",
        (token) => {
            expect(() => decodeToken(token)).toThrow(USER_NOT_AUTHORIZED);
        },
    );

    it("throws when the signature does not match the secret", () => {
        const token = signToken(context, "another-secret");

        expect(() => decodeToken(token)).toThrow(USER_NOT_AUTHORIZED);
    });

    it("throws when the token is expired", () => {
        const token = sign(context, "test-secret", { expiresIn: -1 });

        expect(() => decodeToken(token)).toThrow(USER_NOT_AUTHORIZED);
    });

    it("throws when the payload is not an object", () => {
        const token = sign("plain-string", "test-secret");

        expect(() => decodeToken(token)).toThrow(USER_NOT_AUTHORIZED);
    });

    it.each([
        ["id is undefined", { ...context, id: undefined }],
        ["id is empty", { ...context, id: "" }],
        ["id is not a string", { ...context, id: 123 }],
        ["id is not a UUID", { ...context, id: "not-a-uuid" }],
        ["id is a UUID v1", { ...context, id: "f47ac10b-58cc-1372-a567-0e02b2c3d479" }],
        ["id is a UUID v5", { ...context, id: "f47ac10b-58cc-5372-a567-0e02b2c3d479" }],
        ["id is a malformed UUID v4", { ...context, id: "f47ac10b-58cc-4372-a567" }],
        ["fullName is undefined", { ...context, fullName: undefined }],
        ["fullName is empty", { ...context, fullName: "" }],
        ["fullName is not a string", { ...context, fullName: 123 }],
        ["typeUser is undefined", { ...context, typeUser: undefined }],
        ["typeUser is invalid", { ...context, typeUser: "INVALID" }],
    ])("throws when %s", (_scenario, payload) => {
        const token = signToken(payload);

        expect(() => decodeToken(token)).toThrow(USER_NOT_AUTHORIZED);
    });
});
