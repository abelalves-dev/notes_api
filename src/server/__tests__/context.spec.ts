import { type NoteContext } from "@middlewares/context/NoteContext";
import { encodePayload } from "@middlewares/jwt/encodePayload";
import { UserType } from "@utils/enums/userType";
import type { Request, Response } from "express";
import { sign } from "jsonwebtoken";

import { buildContext } from "../context";

jest.mock("@config/env", () => ({
    env: { nodeEnv: "development", jwt: { secret: "test-secret", expiresIn: 3600 } },
}));

const user: NoteContext = {
    id: "f47ac10b-58cc-4372-a567-0e02b2c3d479",
    fullName: "John Doe",
    typeUser: UserType.BASIC,
};

const buildRequest = (cookie?: string): Request =>
    ({ headers: cookie === undefined ? {} : { cookie } }) as unknown as Request;

const res = {} as Response;

describe("buildContext", () => {
    it("includes the request and the response", async () => {
        const req = buildRequest();

        const context = await buildContext({ req, res });

        expect(context.req).toBe(req);
        expect(context.res).toBe(res);
    });

    it("leaves the user undefined when there is no cookie header", async () => {
        const context = await buildContext({ req: buildRequest(), res });

        expect(context.user).toBeUndefined();
    });

    it("leaves the user undefined when there is no accessToken cookie", async () => {
        const token = encodePayload(user);

        const context = await buildContext({ req: buildRequest(`token=${token}`), res });

        expect(context.user).toBeUndefined();
    });

    it("decodes the authenticated user from the accessToken cookie", async () => {
        const token = encodePayload(user);

        const context = await buildContext({ req: buildRequest(`accessToken=${token}`), res });

        expect(context.user).toEqual(user);
    });

    it("leaves the user undefined when the token is malformed", async () => {
        const context = await buildContext({ req: buildRequest("accessToken=not-a-token"), res });

        expect(context.user).toBeUndefined();
    });

    it("leaves the user undefined when the signature is invalid", async () => {
        const [header, payload] = encodePayload(user).split(".");
        const token = `${header}.${payload}.invalid-signature`;

        const context = await buildContext({ req: buildRequest(`accessToken=${token}`), res });

        expect(context.user).toBeUndefined();
    });

    it("leaves the user undefined when the token is expired", async () => {
        const token = sign(user, "test-secret", { expiresIn: -1 });

        const context = await buildContext({ req: buildRequest(`accessToken=${token}`), res });

        expect(context.user).toBeUndefined();
    });
});
