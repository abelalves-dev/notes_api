import { USER_NOT_AUTHORIZED } from "@config/constatns";
import { noteContext } from "@middlewares/context/NoteContext";
import { decodeRefreshToken } from "@middlewares/jwt/decodeRefreshToken";
import { encodeRefreshToken } from "@middlewares/jwt/encodeRefreshToken";
import { hashToken } from "@utils/crypto/hashToken";

import {
    issueRefreshToken,
    revokeRefreshToken,
    rotateRefreshToken,
} from "../RefreshTokenRepository";

jest.mock("@config/env", () => ({
    env: {
        jwt: {
            secret: "access-secret",
            expiresIn: 3600,
            refreshSecret: "refresh-secret",
            refreshExpiresIn: 604800,
        },
    },
}));

jest.mock("@middlewares/context/NoteContext", () => ({
    noteContext: jest.fn(),
}));

const USER_ID = "f47ac10b-58cc-4372-a567-0e02b2c3d479";
const FAMILY_ID = "9b2f8a1e-3c4d-4e5f-8a9b-0c1d2e3f4a5b";

type FakeRepository = {
    findOneBy: jest.Mock;
    update: jest.Mock;
    insert: jest.Mock;
};

describe("RefreshTokenRepository", () => {
    let repository: FakeRepository;

    beforeEach(() => {
        repository = {
            findOneBy: jest.fn(),
            update: jest.fn().mockResolvedValue(undefined),
            insert: jest.fn().mockResolvedValue(undefined),
        };

        jest.mocked(noteContext).mockImplementation((_context, run) =>
            Promise.resolve(
                run({
                    getRepository: () => repository,
                } as unknown as Parameters<typeof run>[0]),
            ),
        );
    });

    const encodedToken = (): string => encodeRefreshToken({ id: USER_ID, familyId: FAMILY_ID });

    describe("issueRefreshToken", () => {
        it("stores the hashed token of a new family and returns the raw token", async () => {
            const token = await issueRefreshToken({ id: USER_ID });

            expect(repository.insert).toHaveBeenCalledWith(
                expect.objectContaining({
                    userId: USER_ID,
                    tokenHash: hashToken(token),
                    familyId: expect.any(String),
                    expiresAt: expect.any(Date),
                }),
            );

            expect(decodeRefreshToken(token).id).toBe(USER_ID);
        });
    });

    describe("rotateRefreshToken", () => {
        it("revokes the current token and issues a new one in the same family", async () => {
            const token = encodedToken();

            repository.findOneBy.mockResolvedValue({
                id: "row-id",
                userId: USER_ID,
                familyId: FAMILY_ID,
                revokedAt: null,
                expiresAt: new Date(Date.now() + 60_000),
            });

            const rotated = await rotateRefreshToken(token);

            expect(repository.update).toHaveBeenCalledWith(
                { id: "row-id" },
                { revokedAt: expect.any(Date) },
            );
            expect(repository.insert).toHaveBeenCalledTimes(1);
            expect(rotated.userId).toBe(USER_ID);
            expect(decodeRefreshToken(rotated.refreshToken)).toEqual({
                id: USER_ID,
                familyId: FAMILY_ID,
            });
        });

        it("revokes the whole family when the token was already rotated", async () => {
            repository.findOneBy.mockResolvedValue(null);

            await expect(rotateRefreshToken(encodedToken())).rejects.toThrow(USER_NOT_AUTHORIZED);

            expect(repository.update).toHaveBeenCalledWith(
                { familyId: FAMILY_ID, userId: USER_ID },
                { revokedAt: expect.any(Date) },
            );
        });

        it("revokes the whole family when the token is expired", async () => {
            repository.findOneBy.mockResolvedValue({
                id: "row-id",
                userId: USER_ID,
                familyId: FAMILY_ID,
                revokedAt: null,
                expiresAt: new Date(Date.now() - 1),
            });

            await expect(rotateRefreshToken(encodedToken())).rejects.toThrow(USER_NOT_AUTHORIZED);

            expect(repository.update).toHaveBeenCalledWith(
                { familyId: FAMILY_ID, userId: USER_ID },
                { revokedAt: expect.any(Date) },
            );
        });

        it("rejects an invalid token without touching the database", async () => {
            await expect(rotateRefreshToken("not-a-token")).rejects.toThrow(USER_NOT_AUTHORIZED);

            expect(repository.update).not.toHaveBeenCalled();
        });
    });

    describe("revokeRefreshToken", () => {
        it("revokes the stored token", async () => {
            const token = encodedToken();

            await revokeRefreshToken(token);

            expect(repository.update).toHaveBeenCalledWith(
                { tokenHash: hashToken(token), userId: USER_ID },
                { revokedAt: expect.any(Date) },
            );
        });

        it("does nothing without a token", async () => {
            await revokeRefreshToken();

            expect(noteContext).not.toHaveBeenCalled();
        });

        it("ignores an invalid token", async () => {
            await revokeRefreshToken("not-a-token");

            expect(repository.update).not.toHaveBeenCalled();
        });
    });
});
