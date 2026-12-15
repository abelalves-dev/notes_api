import { USER_TOO_MANY_ATTEMPTS } from "@config/constatns";

import { FailureRateLimiter } from "../FailureRateLimiter";

const OPTIONS = { maxAttempts: 3, windowMs: 60_000 };

describe("FailureRateLimiter", () => {
    beforeEach(() => {
        jest.useFakeTimers();
        jest.setSystemTime(new Date("2026-01-01T00:00:00Z"));
    });

    afterEach(() => {
        jest.useRealTimers();
    });

    it("allows attempts below the limit", () => {
        const limiter = new FailureRateLimiter(OPTIONS);

        limiter.registerFailure("key");
        limiter.registerFailure("key");

        expect(() => limiter.assertAllowed("key")).not.toThrow();
    });

    it("blocks after too many failures", () => {
        const limiter = new FailureRateLimiter(OPTIONS);

        limiter.registerFailure("key");
        limiter.registerFailure("key");
        limiter.registerFailure("key");

        expect(() => limiter.assertAllowed("key")).toThrow(USER_TOO_MANY_ATTEMPTS);
    });

    it("keeps different keys independent", () => {
        const limiter = new FailureRateLimiter(OPTIONS);

        limiter.registerFailure("first");
        limiter.registerFailure("first");
        limiter.registerFailure("first");

        expect(() => limiter.assertAllowed("second")).not.toThrow();
    });

    it("allows attempts again after the window expires", () => {
        const limiter = new FailureRateLimiter(OPTIONS);

        limiter.registerFailure("key");
        limiter.registerFailure("key");
        limiter.registerFailure("key");

        jest.advanceTimersByTime(OPTIONS.windowMs);

        expect(() => limiter.assertAllowed("key")).not.toThrow();
        limiter.registerFailure("key");
        expect(() => limiter.assertAllowed("key")).not.toThrow();
    });

    it("resets a single key", () => {
        const limiter = new FailureRateLimiter(OPTIONS);

        limiter.registerFailure("key");
        limiter.registerFailure("key");
        limiter.registerFailure("key");
        limiter.reset("key");

        expect(() => limiter.assertAllowed("key")).not.toThrow();
    });

    it("clears every key", () => {
        const limiter = new FailureRateLimiter(OPTIONS);

        limiter.registerFailure("first");
        limiter.registerFailure("first");
        limiter.registerFailure("first");
        limiter.registerFailure("second");
        limiter.registerFailure("second");
        limiter.registerFailure("second");
        limiter.clear();

        expect(() => limiter.assertAllowed("first")).not.toThrow();
        expect(() => limiter.assertAllowed("second")).not.toThrow();
    });
});
