import { env } from "@config/env";
import type { Response } from "express";

import { clearTokenCookie } from "../clearTokenCookie";

jest.mock("@config/env", () => ({
    env: { nodeEnv: "development", jwt: { secret: "test-secret", expiresIn: 3600 } },
}));

const buildResponse = (): { clearCookie: jest.Mock } => ({ clearCookie: jest.fn() });

describe("clearTokenCookie", () => {
    let res: ReturnType<typeof buildResponse>;

    beforeEach(() => {
        env.nodeEnv = "development";
        res = buildResponse();
    });

    it("clears the accessToken cookie", () => {
        clearTokenCookie(res as unknown as Response);

        expect(res.clearCookie).toHaveBeenCalledWith("accessToken", expect.any(Object));
    });

    it("uses the same options as setTokenCookie so the browser removes the cookie", () => {
        clearTokenCookie(res as unknown as Response);

        expect(res.clearCookie).toHaveBeenCalledWith(
            "accessToken",
            expect.objectContaining({ httpOnly: true, path: "/", sameSite: "lax" }),
        );
    });

    it("does not set secure outside production", () => {
        clearTokenCookie(res as unknown as Response);

        expect(res.clearCookie).toHaveBeenCalledWith(
            "accessToken",
            expect.objectContaining({ secure: false }),
        );
    });

    it("matches the production cookie options", () => {
        env.nodeEnv = "production";

        clearTokenCookie(res as unknown as Response);

        expect(res.clearCookie).toHaveBeenCalledWith(
            "accessToken",
            expect.objectContaining({ secure: true, sameSite: "none" }),
        );
    });
});
