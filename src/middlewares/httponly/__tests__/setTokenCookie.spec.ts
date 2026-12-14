import { env } from "@config/env";
import type { Response } from "express";

import { setTokenCookie } from "../setTokenCookie";

jest.mock("@config/env", () => ({
    env: { nodeEnv: "development", jwt: { secret: "test-secret", expiresIn: 3600 } },
}));

const buildResponse = (): { cookie: jest.Mock } => ({ cookie: jest.fn() });

describe("setTokenCookie", () => {
    let res: ReturnType<typeof buildResponse>;

    beforeEach(() => {
        env.nodeEnv = "development";
        res = buildResponse();
    });

    it("sets the accessToken cookie with the given token", () => {
        setTokenCookie(res as unknown as Response, "token-value");

        expect(res.cookie).toHaveBeenCalledWith("accessToken", "token-value", expect.any(Object));
    });

    it("marks the cookie as httpOnly", () => {
        setTokenCookie(res as unknown as Response, "token-value");

        expect(res.cookie).toHaveBeenCalledWith(
            "accessToken",
            "token-value",
            expect.objectContaining({ httpOnly: true }),
        );
    });

    it("scopes the cookie to the whole site", () => {
        setTokenCookie(res as unknown as Response, "token-value");

        expect(res.cookie).toHaveBeenCalledWith(
            "accessToken",
            "token-value",
            expect.objectContaining({ path: "/", sameSite: "lax" }),
        );
    });

    it("does not set secure outside production", () => {
        setTokenCookie(res as unknown as Response, "token-value");

        expect(res.cookie).toHaveBeenCalledWith(
            "accessToken",
            "token-value",
            expect.objectContaining({ secure: false }),
        );
    });

    it("sets secure in production", () => {
        env.nodeEnv = "production";

        setTokenCookie(res as unknown as Response, "token-value");

        expect(res.cookie).toHaveBeenCalledWith(
            "accessToken",
            "token-value",
            expect.objectContaining({ secure: true }),
        );
    });

    it("allows cross-site cookies in production", () => {
        env.nodeEnv = "production";

        setTokenCookie(res as unknown as Response, "token-value");

        expect(res.cookie).toHaveBeenCalledWith(
            "accessToken",
            "token-value",
            expect.objectContaining({ sameSite: "none" }),
        );
    });

    it("expires the cookie together with the token", () => {
        setTokenCookie(res as unknown as Response, "token-value");

        expect(res.cookie).toHaveBeenCalledWith(
            "accessToken",
            "token-value",
            expect.objectContaining({ maxAge: 3600 * 1000 }),
        );
    });
});
