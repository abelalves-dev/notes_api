import { USER_TOO_MANY_ATTEMPTS } from "@config/constatns";
import { hashToken } from "@utils/crypto/hashToken";
import type { Request } from "express";

import {
    assertRateAllowed,
    clientIp,
    forgotPasswordKey,
    loginKey,
    loginRateLimiter,
    mfaSetupKey,
    registerRateFailure,
    resetAuthRateLimiters,
    resetRate,
} from "../authRateLimiters";

const req = { ip: "203.0.113.10" } as unknown as Request;

describe("authRateLimiters", () => {
    beforeEach(() => {
        resetAuthRateLimiters();
    });

    it("uses req.ip as the client identifier", () => {
        expect(clientIp(req)).toBe("203.0.113.10");
    });

    it("falls back to the socket address", () => {
        expect(clientIp({ socket: { remoteAddress: "127.0.0.1" } } as unknown as Request)).toBe(
            "127.0.0.1",
        );
    });

    it("normalizes identifiers in login and recovery keys", () => {
        expect(loginKey(req, " John@Example.com ")).toBe("login:203.0.113.10:john@example.com");
        expect(forgotPasswordKey(req, " John@Example.com ")).toBe(
            "forgot-password:203.0.113.10:john@example.com",
        );
    });

    it("hashes the setup token instead of storing it in the key", () => {
        const key = mfaSetupKey(req, "raw-setup-token");

        expect(key).toBe(`mfa-setup:203.0.113.10:${hashToken("raw-setup-token")}`);
        expect(key).not.toContain("raw-setup-token");
    });

    it("blocks a key after repeated failures and allows it again after reset", () => {
        const guards = [{ limiter: loginRateLimiter, key: "login:203.0.113.10:john" }];

        registerRateFailure(guards);
        registerRateFailure(guards);
        registerRateFailure(guards);
        registerRateFailure(guards);
        registerRateFailure(guards);

        expect(() => assertRateAllowed(guards)).toThrow(USER_TOO_MANY_ATTEMPTS);

        resetRate(guards);

        expect(() => assertRateAllowed(guards)).not.toThrow();
    });
});
