import "reflect-metadata";

import {
    USER_DELETE_FAILED,
    USER_DELETE_SUCCESS,
    USER_LOGGED_OUT,
    USER_LOGIN_FAILED,
    USER_NOT_AUTHORIZED,
    USER_NOT_FOUND,
    USER_REGISTER_FAILED,
    USER_UPDATE_FAILED,
} from "@config/constatns";
import { UserGender } from "@utils/enums/userGender";
import { UserType } from "@utils/enums/userType";
import type { Request, Response } from "express";

const userFindOne = jest.fn();
const userSave = jest.fn();
const verifyMfa = jest.fn();
const comparePassword = jest.fn();
const hashPassword = jest.fn();
const issueRefreshToken = jest.fn();
const revokeRefreshToken = jest.fn();
const rotateRefreshToken = jest.fn();
const noteContext = jest.fn();
const setTokenCookie = jest.fn();
const setRefreshTokenCookie = jest.fn();
const clearTokenCookie = jest.fn();
const clearRefreshTokenCookie = jest.fn();
const getRefreshTokenCookie = jest.fn();
const encodePayload = jest.fn();

jest.mock("type-graphql", () => {
    const actual = jest.requireActual<typeof import("type-graphql")>("type-graphql");

    return {
        ...actual,
        Resolver: () => () => undefined,
        Mutation: () => () => undefined,
        Arg: () => () => undefined,
        Ctx: () => () => undefined,
        Authorized: () => () => undefined,
    };
});

jest.mock("@config/mfa/verifyMfa", () => ({
    verifyMfa: (...args: unknown[]) => verifyMfa(...args),
}));
jest.mock("@utils/password/passwordUtils", () => ({
    comparePassword: (...args: unknown[]) => comparePassword(...args),
    hashPassword: (...args: unknown[]) => hashPassword(...args),
}));
jest.mock("@repositories/RefreshTokenRepository", () => ({
    issueRefreshToken: (...args: unknown[]) => issueRefreshToken(...args),
    revokeRefreshToken: (...args: unknown[]) => revokeRefreshToken(...args),
    rotateRefreshToken: (...args: unknown[]) => rotateRefreshToken(...args),
}));
jest.mock("@middlewares/context/NoteContext", () => ({
    noteContext: (...args: unknown[]) => noteContext(...args),
}));
jest.mock("@middlewares/httponly/setTokenCookie", () => ({
    setTokenCookie: (...args: unknown[]) => setTokenCookie(...args),
}));
jest.mock("@middlewares/httponly/setRefreshTokenCookie", () => ({
    setRefreshTokenCookie: (...args: unknown[]) => setRefreshTokenCookie(...args),
}));
jest.mock("@middlewares/httponly/clearTokenCookie", () => ({
    clearTokenCookie: (...args: unknown[]) => clearTokenCookie(...args),
}));
jest.mock("@middlewares/httponly/clearRefreshTokenCookie", () => ({
    clearRefreshTokenCookie: (...args: unknown[]) => clearRefreshTokenCookie(...args),
}));
jest.mock("@middlewares/httponly/getRefreshTokenCookie", () => ({
    getRefreshTokenCookie: (...args: unknown[]) => getRefreshTokenCookie(...args),
}));
jest.mock("@middlewares/jwt/encodePayload", () => ({
    encodePayload: (...args: unknown[]) => encodePayload(...args),
}));

import { User } from "@entities/User";
import type { GraphQLContext } from "@middlewares/context/GraphQLContext";
import { UserResolver } from "@resolvers/user/UserResolver";

const ID = "f47ac10b-58cc-4372-a567-0e02b2c3d479";

function makeUser(overrides: Partial<User> = {}): User {
    return Object.assign(new User(), {
        id: ID,
        fullName: "John Doe",
        gender: UserGender.MALE,
        dateBirth: new Date("1990-01-01T00:00:00Z"),
        username: "john.doe",
        email: "john@example.com",
        password: "hashed",
        typeUser: UserType.BASIC,
        twoFactorEnabled: true,
        twoFactorSecret: "SECRET",
        ...overrides,
    });
}

function expectedDto(user: User) {
    return {
        fullName: user.fullName,
        gender: user.gender,
        dateBirth: user.dateBirth.toDateString(),
        username: user.username,
        email: user.email,
        typeUser: user.typeUser,
    };
}

function makeContext(user?: { id: string; fullName: string; typeUser: UserType }): GraphQLContext {
    return {
        req: { headers: {} } as unknown as Request,
        res: { cookie: jest.fn(), clearCookie: jest.fn() } as unknown as Response,
        ...(user ? { user } : {}),
    };
}

function mockEntityManager(entity: User | null): void {
    noteContext.mockImplementation((_context, run: (em: unknown) => unknown) =>
        Promise.resolve(
            run({
                findOneOrFail: jest.fn().mockResolvedValue(entity),
                save: jest.fn().mockResolvedValue(entity),
                softRemove: jest.fn().mockResolvedValue(entity),
                getRepository: () => ({ findOneBy: jest.fn().mockResolvedValue(entity) }),
            }),
        ),
    );
}

describe("UserResolver", () => {
    let resolver: UserResolver;

    beforeEach(() => {
        resolver = new UserResolver();
        jest.spyOn(User, "findOne").mockImplementation(
            (...args: unknown[]) => userFindOne(...args) as never,
        );
        jest.spyOn(User, "save").mockImplementation(
            (...args: unknown[]) => userSave(...args) as never,
        );
        getRefreshTokenCookie.mockReturnValue("raw-refresh");
        issueRefreshToken.mockResolvedValue("new-refresh");
        encodePayload.mockReturnValue("access-token");
        verifyMfa.mockReturnValue(true);
        comparePassword.mockResolvedValue(true);
        hashPassword.mockResolvedValue("hashed");
        rotateRefreshToken.mockResolvedValue({ userId: ID, refreshToken: "rotated" });
        revokeRefreshToken.mockResolvedValue(undefined);
    });

    describe("userLogin", () => {
        it("finds the user by username or email and starts a session", async () => {
            const user = makeUser();
            userFindOne.mockResolvedValue(user);
            const context = makeContext();

            await expect(
                resolver.userLogin({ username: "john.doe", password: "secret" }, context),
            ).resolves.toEqual(expectedDto(user));

            expect(User.findOne).toHaveBeenCalledWith({
                where: [{ username: "john.doe" }, { email: "john.doe" }],
            });
            expect(comparePassword).toHaveBeenCalledWith("hashed", "secret");
            expect(encodePayload).toHaveBeenCalledWith({
                id: ID,
                fullName: "John Doe",
                typeUser: UserType.BASIC,
            });
            expect(setTokenCookie).toHaveBeenCalledWith(context.res, "access-token");
            expect(issueRefreshToken).toHaveBeenCalledWith({ id: ID });
            expect(setRefreshTokenCookie).toHaveBeenCalledWith(context.res, "new-refresh");
        });

        it("throws USER_NOT_FOUND when no user matches", async () => {
            userFindOne.mockResolvedValue(null);

            await expect(
                resolver.userLogin({ username: "unknown", password: "secret" }, makeContext()),
            ).rejects.toThrow(USER_NOT_FOUND);
        });

        it("throws USER_LOGIN_FAILED for a wrong password", async () => {
            userFindOne.mockResolvedValue(makeUser());
            comparePassword.mockResolvedValue(false);

            await expect(
                resolver.userLogin({ username: "john.doe", password: "wrong" }, makeContext()),
            ).rejects.toThrow(USER_LOGIN_FAILED);
            expect(issueRefreshToken).not.toHaveBeenCalled();
        });
    });

    describe("userLogout", () => {
        it("revokes the refresh token and clears both cookies", async () => {
            const context = makeContext();

            await expect(resolver.userLogout(context)).resolves.toEqual({
                message: USER_LOGGED_OUT,
            });
            expect(getRefreshTokenCookie).toHaveBeenCalledWith(context.req);
            expect(revokeRefreshToken).toHaveBeenCalledWith("raw-refresh");
            expect(clearTokenCookie).toHaveBeenCalledWith(context.res);
            expect(clearRefreshTokenCookie).toHaveBeenCalledWith(context.res);
        });
    });

    describe("userForgotPassword", () => {
        const input = { email: "john@example.com", codeMfa: "123456" };

        it("logs in when the email exists and the MFA code is valid", async () => {
            const user = makeUser();
            userFindOne.mockResolvedValue(user);
            const context = makeContext();

            await expect(resolver.userForgotPassword(input, context)).resolves.toEqual(
                expectedDto(user),
            );
            expect(User.findOne).toHaveBeenCalledWith({ where: { email: input.email } });
            expect(verifyMfa).toHaveBeenCalledWith({
                codeMfa: input.codeMfa,
                secret: "SECRET",
            });
            expect(setTokenCookie).toHaveBeenCalledWith(context.res, "access-token");
            expect(setRefreshTokenCookie).toHaveBeenCalledWith(context.res, "new-refresh");
        });

        it.each([
            ["unknown email", null, true],
            ["MFA disabled", makeUser({ twoFactorEnabled: false }), true],
            ["missing secret", makeUser({ twoFactorSecret: null }), true],
            ["wrong code", makeUser(), false],
        ])("throws USER_NOT_AUTHORIZED for %s", async (_label, user, mfaValid) => {
            userFindOne.mockResolvedValue(user);
            verifyMfa.mockReturnValue(mfaValid);

            await expect(resolver.userForgotPassword(input, makeContext())).rejects.toThrow(
                USER_NOT_AUTHORIZED,
            );
            expect(setTokenCookie).not.toHaveBeenCalled();
            expect(issueRefreshToken).not.toHaveBeenCalled();
        });
    });

    describe("refreshToken", () => {
        it("rotates the token, loads the user and sets new cookies", async () => {
            const user = makeUser();
            mockEntityManager(user);
            const context = makeContext();

            await expect(resolver.refreshToken(context)).resolves.toEqual(expectedDto(user));
            expect(rotateRefreshToken).toHaveBeenCalledWith("raw-refresh");
            expect(noteContext).toHaveBeenCalledWith({ id: ID }, expect.any(Function));
            expect(setTokenCookie).toHaveBeenCalledWith(context.res, "access-token");
            expect(setRefreshTokenCookie).toHaveBeenCalledWith(context.res, "rotated");
        });

        it("throws USER_NOT_FOUND when the user no longer exists", async () => {
            mockEntityManager(null);

            await expect(resolver.refreshToken(makeContext())).rejects.toThrow(USER_NOT_FOUND);
            expect(setTokenCookie).not.toHaveBeenCalled();
        });
    });

    describe("userCreate", () => {
        it("hashes the password and creates a BASIC user", async () => {
            const saved = makeUser();
            userSave.mockResolvedValue(saved);

            const result = await resolver.userCreate({
                fullName: "John Doe",
                gender: UserGender.MALE,
                dateBirth: new Date("1990-01-01T00:00:00Z"),
                username: "john.doe",
                email: "john@example.com",
                password: "secret",
            });

            expect(hashPassword).toHaveBeenCalledWith("secret");
            expect(userSave).toHaveBeenCalledWith(
                expect.objectContaining({ password: "hashed", typeUser: UserType.BASIC }),
            );
            expect(result).toEqual(expectedDto(saved));
        });

        it("throws USER_REGISTER_FAILED when persistence fails", async () => {
            const consoleSpy = jest.spyOn(console, "error").mockImplementation(() => undefined);
            userSave.mockRejectedValue(new Error("db down"));

            await expect(
                resolver.userCreate({
                    fullName: "John Doe",
                    gender: UserGender.MALE,
                    dateBirth: new Date("1990-01-01T00:00:00Z"),
                    username: "john.doe",
                    email: "john@example.com",
                    password: "secret",
                }),
            ).rejects.toThrow(USER_REGISTER_FAILED);
            consoleSpy.mockRestore();
        });
    });

    describe("userUpdateProfile", () => {
        const authUser = { id: ID, fullName: "John Doe", typeUser: UserType.BASIC };
        const update = { fullName: "Jane Doe" };

        it("updates the user in a transaction and refreshes the access cookie", async () => {
            const entity = makeUser({ fullName: "Jane Doe" });
            mockEntityManager(entity);
            const context = makeContext(authUser);

            await expect(resolver.userUpdateProfile(context, update)).resolves.toEqual(
                expectedDto(entity),
            );
            expect(noteContext).toHaveBeenCalledWith({ id: ID }, expect.any(Function));
            expect(setTokenCookie).toHaveBeenCalledWith(context.res, "access-token");
        });

        it("hashes a new password before saving", async () => {
            const entity = makeUser();
            mockEntityManager(entity);

            await resolver.userUpdateProfile(makeContext(authUser), { password: "new-secret" });

            expect(hashPassword).toHaveBeenCalledWith("new-secret");
        });

        it("throws USER_NOT_AUTHORIZED without an authenticated user", async () => {
            await expect(resolver.userUpdateProfile(makeContext(), update)).rejects.toThrow(
                USER_NOT_AUTHORIZED,
            );
        });

        it("throws USER_UPDATE_FAILED when the transaction fails", async () => {
            const consoleSpy = jest.spyOn(console, "error").mockImplementation(() => undefined);
            noteContext.mockRejectedValue(new Error("db down"));

            await expect(resolver.userUpdateProfile(makeContext(authUser), update)).rejects.toThrow(
                USER_UPDATE_FAILED,
            );
            consoleSpy.mockRestore();
        });
    });

    describe("userDeleteProfile", () => {
        const authUser = { id: ID, fullName: "John Doe", typeUser: UserType.BASIC };

        it("soft-removes the user, revokes the token and clears cookies", async () => {
            mockEntityManager(makeUser());
            const context = makeContext(authUser);

            await expect(resolver.userDeleteProfile(context)).resolves.toEqual({
                message: USER_DELETE_SUCCESS,
            });
            expect(noteContext).toHaveBeenCalledWith({ id: ID }, expect.any(Function));
            expect(revokeRefreshToken).toHaveBeenCalledWith("raw-refresh");
            expect(clearTokenCookie).toHaveBeenCalledWith(context.res);
            expect(clearRefreshTokenCookie).toHaveBeenCalledWith(context.res);
        });

        it("throws USER_NOT_AUTHORIZED without an authenticated user", async () => {
            await expect(resolver.userDeleteProfile(makeContext())).rejects.toThrow(
                USER_NOT_AUTHORIZED,
            );
        });

        it("throws USER_DELETE_FAILED when the transaction fails", async () => {
            const consoleSpy = jest.spyOn(console, "error").mockImplementation(() => undefined);
            noteContext.mockRejectedValue(new Error("db down"));

            await expect(resolver.userDeleteProfile(makeContext(authUser))).rejects.toThrow(
                USER_DELETE_FAILED,
            );
            consoleSpy.mockRestore();
        });
    });

    describe("verifyMFACode", () => {
        const authUser = { id: ID, fullName: "John Doe", typeUser: UserType.BASIC };

        it("checks the code for the authenticated user", async () => {
            mockEntityManager(makeUser());

            await expect(
                resolver.verifyMFACode(makeContext(authUser), { codeMfa: "123456" }),
            ).resolves.toBeUndefined();
            expect(verifyMfa).toHaveBeenCalledWith({
                codeMfa: "123456",
                secret: "SECRET",
            });
        });

        it("throws USER_NOT_FOUND without an authenticated user", async () => {
            await expect(
                resolver.verifyMFACode(makeContext(), { codeMfa: "123456" }),
            ).rejects.toThrow(USER_NOT_FOUND);
        });

        it("throws USER_NOT_AUTHORIZED when the code is wrong", async () => {
            mockEntityManager(makeUser());
            verifyMfa.mockReturnValue(false);

            await expect(
                resolver.verifyMFACode(makeContext(authUser), { codeMfa: "000000" }),
            ).rejects.toThrow(USER_NOT_AUTHORIZED);
        });

        it("throws USER_NOT_AUTHORIZED when the transaction fails", async () => {
            noteContext.mockRejectedValue(new Error("db down"));

            await expect(
                resolver.verifyMFACode(makeContext(authUser), { codeMfa: "123456" }),
            ).rejects.toThrow(USER_NOT_AUTHORIZED);
        });
    });
});
