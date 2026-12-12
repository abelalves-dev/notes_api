import { USER_NOT_AUTHORIZED } from "@config/constatns";
import { UserType } from "@utils/enums/userType";
import { sign } from "jsonwebtoken";

import { type NoteContext } from "../../context/NoteContext";
import { verifyToken } from "../verifyToken";

jest.mock("@config/env", () => ({
    env: { jwt: { secret: "test-secret" } },
}));

const context: NoteContext = {
    id: "f47ac10b-58cc-4372-a567-0e02b2c3d479",
    fullName: "John Doe",
    typeUser: UserType.BASIC,
};

const signToken = (payload: object, secret = "test-secret"): string => sign(payload, secret);

describe("verifyToken", () => {
    it("resolves for a valid token", async () => {
        const token = signToken(context);

        await expect(verifyToken(token)).resolves.toBeUndefined();
    });

    it("resolves without validating the payload shape", async () => {
        const token = signToken({ foo: "bar" });

        await expect(verifyToken(token)).resolves.toBeUndefined();
    });

    it("resolves for a token with a string payload", async () => {
        const token = sign("plain-string", "test-secret");

        await expect(verifyToken(token)).resolves.toBeUndefined();
    });

    it.each(Object.values(UserType))("resolves for the user type %s", async (typeUser) => {
        const token = signToken({ ...context, typeUser });

        await expect(verifyToken(token)).resolves.toBeUndefined();
    });

    it.each([undefined, ""])("rejects when the token is missing (%p)", async (token) => {
        await expect(verifyToken(token)).rejects.toThrow(USER_NOT_AUTHORIZED);
    });

    it.each(["not-a-token", "a.b.c"])("rejects when the token is malformed (%s)", async (token) => {
        await expect(verifyToken(token)).rejects.toThrow(USER_NOT_AUTHORIZED);
    });

    it("rejects when the signature does not match the secret", async () => {
        const token = signToken(context, "another-secret");

        await expect(verifyToken(token)).rejects.toThrow(USER_NOT_AUTHORIZED);
    });

    it("rejects when the token is expired", async () => {
        const token = sign(context, "test-secret", { expiresIn: -1 });

        await expect(verifyToken(token)).rejects.toThrow(USER_NOT_AUTHORIZED);
    });
});
