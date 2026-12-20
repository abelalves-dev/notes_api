import { env } from "@config/env";
import type { Request, Response } from "express";

import { clearRefreshTokenCookie } from "../clearRefreshTokenCookie";
import { getRefreshTokenCookie } from "../getRefreshTokenCookie";
import { setRefreshTokenCookie } from "../setRefreshTokenCookie";

jest.mock("@config/env", () => ({
    env: {
        nodeEnv: "development",
        jwt: {
            secret: "access-secret",
            expiresIn: 3600,
            refreshSecret: "refresh-secret",
            refreshExpiresIn: 604800,
        },
    },
}));

const buildResponse = (): { cookie: jest.Mock; clearCookie: jest.Mock } => ({
    cookie: jest.fn(),
    clearCookie: jest.fn(),
});

const buildRequest = (cookie?: string): Request =>
    ({ headers: cookie === undefined ? {} : { cookie } }) as unknown as Request;

describe("refresh token cookies", () => {
    beforeEach(() => {
        env.nodeEnv = "development";
    });

    describe("setRefreshTokenCookie", () => {
        it("sets the refreshToken cookie with the refresh expiration", () => {
            const res = buildResponse();

            setRefreshTokenCookie(res as unknown as Response, "refresh-value");

            expect(res.cookie).toHaveBeenCalledWith(
                "refreshToken",
                "refresh-value",
                expect.objectContaining({ httpOnly: true, path: "/", maxAge: 604800 * 1000 }),
            );
        });
    });

    describe("getRefreshTokenCookie", () => {
        it("returns the refreshToken cookie value", () => {
            expect(getRefreshTokenCookie(buildRequest("refreshToken=refresh-value"))).toBe(
                "refresh-value",
            );
        });

        it("returns undefined when the refreshToken cookie is absent", () => {
            expect(getRefreshTokenCookie(buildRequest("accessToken=access-value"))).toBeUndefined();
        });
    });

    describe("clearRefreshTokenCookie", () => {
        it("clears the refreshToken cookie", () => {
            const res = buildResponse();

            clearRefreshTokenCookie(res as unknown as Response);

            expect(res.clearCookie).toHaveBeenCalledWith("refreshToken", expect.any(Object));
        });
    });
});
