import type { Request } from "express";

import { getTokenCookie } from "../getTokenCookie";

const buildRequest = (cookie?: string): Request =>
    ({ headers: cookie === undefined ? {} : { cookie } }) as unknown as Request;

describe("getTokenCookie", () => {
    it("returns the accessToken cookie value", () => {
        expect(getTokenCookie(buildRequest("accessToken=token-value"))).toBe("token-value");
    });

    it("returns the accessToken among other cookies", () => {
        const request = buildRequest("theme=dark; accessToken=token-value; lang=pt");

        expect(getTokenCookie(request)).toBe("token-value");
    });

    it("decodes URI-encoded values", () => {
        expect(getTokenCookie(buildRequest("accessToken=token%2Evalue"))).toBe("token.value");
    });

    it("returns undefined when there is no cookie header", () => {
        expect(getTokenCookie(buildRequest())).toBeUndefined();
    });

    it("returns undefined when the accessToken cookie is absent", () => {
        expect(getTokenCookie(buildRequest("theme=dark; lang=pt"))).toBeUndefined();
    });
});
