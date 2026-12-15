import "reflect-metadata";

import { UserGender } from "@utils/enums/userGender";
import { UserType } from "@utils/enums/userType";
import { validate, ValidationError } from "class-validator";

import {
    UserAdminCreateInput,
    UserAdminFilterInput,
    UserAdminUpdateInput,
    UserCreateInput,
    UserForgotPassword,
    UserLoginInput,
    UserMFACode,
    UserMfaSetupConfirmInput,
    UserUpdateInput,
} from "../UserInput";

type DtoConstructor<T extends object> = new () => T;

const buildDto = <T extends object>(Dto: DtoConstructor<T>, values: Record<string, unknown>): T =>
    Object.assign(new Dto(), values);

const validateDto = (dto: object): Promise<ValidationError[]> => validate(dto);

const errorProperties = (errors: ValidationError[]): string[] =>
    errors.map((error) => error.property).sort();

const messagesFor = (errors: ValidationError[], property: string): string[] => {
    const error = errors.find((item) => item.property === property);

    return Object.values(error?.constraints ?? {});
};

const validCreateValues = {
    fullName: "John Doe",
    gender: UserGender.MALE,
    dateBirth: "1990-01-01",
    username: "john_doe",
    email: "john@example.com",
    password: "secret123",
};

const validId = "f47ac10b-58cc-4372-a567-0e02b2c3d479";

describe("UserInput", () => {
    describe("UserCreateInput", () => {
        it("accepts a valid input", async () => {
            const input = buildDto(UserCreateInput, validCreateValues);

            await expect(validateDto(input)).resolves.toHaveLength(0);
        });

        it("requires the mandatory fields", async () => {
            const input = buildDto(UserCreateInput, {});

            const errors = await validateDto(input);

            expect(errorProperties(errors)).toEqual([
                "dateBirth",
                "email",
                "fullName",
                "gender",
                "password",
                "username",
            ]);
        });

        it("rejects a full name longer than 255 characters", async () => {
            const input = buildDto(UserCreateInput, {
                ...validCreateValues,
                fullName: "a".repeat(256),
            });

            const errors = await validateDto(input);

            expect(errorProperties(errors)).toEqual(["fullName"]);
        });

        it("rejects an invalid gender", async () => {
            const input = buildDto(UserCreateInput, { ...validCreateValues, gender: "INVALID" });

            const errors = await validateDto(input);

            expect(errorProperties(errors)).toEqual(["gender"]);
        });

        it("rejects an invalid birth date", async () => {
            const input = buildDto(UserCreateInput, {
                ...validCreateValues,
                dateBirth: "not-a-date",
            });

            const errors = await validateDto(input);

            expect(errorProperties(errors)).toEqual(["dateBirth"]);
        });

        it("rejects an invalid username", async () => {
            const input = buildDto(UserCreateInput, {
                ...validCreateValues,
                username: "John Doe",
            });

            const errors = await validateDto(input);

            expect(errorProperties(errors)).toEqual(["username"]);
            expect(messagesFor(errors, "username")).toContain("Username must be valid.");
        });

        it("rejects a username shorter than 2 characters", async () => {
            const input = buildDto(UserCreateInput, { ...validCreateValues, username: "a" });

            const errors = await validateDto(input);

            expect(errorProperties(errors)).toEqual(["username"]);
        });

        it("rejects a username longer than 32 characters", async () => {
            const input = buildDto(UserCreateInput, {
                ...validCreateValues,
                username: `a${"b".repeat(32)}`,
            });

            const errors = await validateDto(input);

            expect(errorProperties(errors)).toEqual(["username"]);
        });

        it("rejects an invalid email", async () => {
            const input = buildDto(UserCreateInput, {
                ...validCreateValues,
                email: "john@",
            });

            const errors = await validateDto(input);

            expect(errorProperties(errors)).toEqual(["email"]);
        });

        it("rejects a password containing whitespace", async () => {
            const input = buildDto(UserCreateInput, {
                ...validCreateValues,
                password: "secret 123",
            });

            const errors = await validateDto(input);

            expect(errorProperties(errors)).toEqual(["password"]);
        });

        it("rejects a password longer than 20 characters", async () => {
            const input = buildDto(UserCreateInput, {
                ...validCreateValues,
                password: "a".repeat(21),
            });

            const errors = await validateDto(input);

            expect(errorProperties(errors)).toEqual(["password"]);
        });
    });

    describe("UserUpdateInput", () => {
        it("accepts an empty input because every field is optional", async () => {
            const input = buildDto(UserUpdateInput, {});

            await expect(validateDto(input)).resolves.toHaveLength(0);
        });

        it("accepts a partial valid input", async () => {
            const input = buildDto(UserUpdateInput, { fullName: "Jane Doe", username: "jane_doe" });

            await expect(validateDto(input)).resolves.toHaveLength(0);
        });

        it("accepts null values because every field is optional", async () => {
            const input = buildDto(UserUpdateInput, {
                fullName: null,
                gender: null,
                dateBirth: null,
                username: null,
                email: null,
                password: null,
            });

            await expect(validateDto(input)).resolves.toHaveLength(0);
        });

        it.each([
            ["fullName", "a".repeat(256)],
            ["gender", "INVALID"],
            ["dateBirth", "not-a-date"],
            ["username", "John Doe"],
            ["email", "john@"],
            ["password", "secret 123"],
        ])("rejects the invalid %s", async (property, value) => {
            const input = buildDto(UserUpdateInput, { [property]: value });

            const errors = await validateDto(input);

            expect(errorProperties(errors)).toEqual([property]);
        });
    });

    describe("UserLoginInput", () => {
        it("accepts a valid username and password", async () => {
            const input = buildDto(UserLoginInput, { username: "john_doe", password: "secret123" });

            await expect(validateDto(input)).resolves.toHaveLength(0);
        });

        it("accepts an email as the identifier", async () => {
            const input = buildDto(UserLoginInput, {
                username: "john@example.com",
                password: "secret123",
            });

            await expect(validateDto(input)).resolves.toHaveLength(0);
        });

        it("rejects an invalid identifier", async () => {
            const input = buildDto(UserLoginInput, { username: "john.doe", password: "secret123" });

            const errors = await validateDto(input);

            expect(errorProperties(errors)).toEqual(["username"]);
            expect(messagesFor(errors, "username")).toContain(
                "Value must be a valid username or email.",
            );
        });

        it("rejects an identifier longer than 255 characters", async () => {
            const input = buildDto(UserLoginInput, {
                username: `${"a".repeat(255)}@example.com`,
                password: "secret123",
            });

            const errors = await validateDto(input);

            expect(errorProperties(errors)).toEqual(["username"]);
        });

        it("rejects a password containing whitespace", async () => {
            const input = buildDto(UserLoginInput, {
                username: "john_doe",
                password: "secret 123",
            });

            const errors = await validateDto(input);

            expect(errorProperties(errors)).toEqual(["password"]);
        });

        it("rejects a password longer than 20 characters", async () => {
            const input = buildDto(UserLoginInput, {
                username: "john_doe",
                password: "a".repeat(21),
            });

            const errors = await validateDto(input);

            expect(errorProperties(errors)).toEqual(["password"]);
        });

        it("accepts a six-digit MFA code", async () => {
            const input = buildDto(UserLoginInput, {
                username: "john_doe",
                password: "secret123",
                codeMfa: "123456",
            });

            await expect(validateDto(input)).resolves.toHaveLength(0);
        });

        it("rejects an invalid MFA code when provided", async () => {
            const input = buildDto(UserLoginInput, {
                username: "john_doe",
                password: "secret123",
                codeMfa: "12a456",
            });

            expect(errorProperties(await validateDto(input))).toEqual(["codeMfa"]);
        });
    });

    describe("UserMfaSetupConfirmInput", () => {
        const valid = { setupToken: "setup-token", codeMfa: "123456" };

        it("accepts a token and a six-digit code", async () => {
            await expect(
                validateDto(buildDto(UserMfaSetupConfirmInput, valid)),
            ).resolves.toHaveLength(0);
        });

        it("rejects an empty setup token", async () => {
            const input = buildDto(UserMfaSetupConfirmInput, { ...valid, setupToken: "" });

            expect(errorProperties(await validateDto(input))).toEqual(["setupToken"]);
        });

        it("rejects an invalid code", async () => {
            const input = buildDto(UserMfaSetupConfirmInput, { ...valid, codeMfa: "123" });

            expect(errorProperties(await validateDto(input))).toEqual(["codeMfa"]);
        });
    });

    describe("UserForgotPassword", () => {
        it("accepts a valid email and a six-digit MFA code", async () => {
            const input = buildDto(UserForgotPassword, {
                email: "john@example.com",
                codeMfa: "123456",
            });

            await expect(validateDto(input)).resolves.toHaveLength(0);
        });

        it("rejects an invalid email", async () => {
            const input = buildDto(UserForgotPassword, {
                email: "john@",
                codeMfa: "123456",
            });

            expect(errorProperties(await validateDto(input))).toEqual(["email"]);
        });

        it.each(["abcdef", "12a456", "123"])("rejects the invalid MFA code %s", async (codeMfa) => {
            const input = buildDto(UserForgotPassword, {
                email: "john@example.com",
                codeMfa,
            });

            expect(errorProperties(await validateDto(input))).toEqual(["codeMfa"]);
        });
    });

    describe("UserMFACode", () => {
        it("accepts a six-digit code", async () => {
            const input = buildDto(UserMFACode, { codeMfa: "123456" });

            await expect(validateDto(input)).resolves.toHaveLength(0);
        });

        it.each(["abcdef", "12a456"])("rejects a non-numeric code %s", async (codeMfa) => {
            const input = buildDto(UserMFACode, { codeMfa });

            expect(errorProperties(await validateDto(input))).toEqual(["codeMfa"]);
        });

        it.each(["", "123", "1234567"])(
            "rejects a code without exactly six digits (%p)",
            async (codeMfa) => {
                const input = buildDto(UserMFACode, { codeMfa });

                expect(errorProperties(await validateDto(input))).toEqual(["codeMfa"]);
            },
        );
    });

    describe("UserAdminFilterInput", () => {
        it("accepts an empty input because every field is optional", async () => {
            const input = buildDto(UserAdminFilterInput, {});

            await expect(validateDto(input)).resolves.toHaveLength(0);
        });

        it("accepts a valid input", async () => {
            const input = buildDto(UserAdminFilterInput, {
                limit: 10,
                offset: 0,
                id: validId,
                fullName: "John Doe",
                gender: UserGender.FEMALE,
                username: "john_doe",
                email: "john@example.com",
                typeUser: UserType.ADMIN,
            });

            await expect(validateDto(input)).resolves.toHaveLength(0);
        });

        it("rejects a non-integer limit", async () => {
            const input = buildDto(UserAdminFilterInput, { limit: 1.5 });

            const errors = await validateDto(input);

            expect(errorProperties(errors)).toEqual(["limit"]);
        });

        it("rejects a non-integer offset", async () => {
            const input = buildDto(UserAdminFilterInput, { offset: "10" });

            const errors = await validateDto(input);

            expect(errorProperties(errors)).toEqual(["offset"]);
        });

        it("rejects an invalid uuid", async () => {
            const input = buildDto(UserAdminFilterInput, { id: "not-a-uuid" });

            const errors = await validateDto(input);

            expect(errorProperties(errors)).toEqual(["id"]);
        });

        it("rejects a uuid that is not version 4", async () => {
            const input = buildDto(UserAdminFilterInput, {
                id: "f47ac10b-58cc-1372-a567-0e02b2c3d479",
            });

            const errors = await validateDto(input);

            expect(errorProperties(errors)).toEqual(["id"]);
        });

        it.each([
            ["fullName", "a".repeat(256)],
            ["gender", "INVALID"],
            ["username", "John Doe"],
            ["email", "john@"],
            ["typeUser", "INVALID"],
        ])("rejects the invalid %s", async (property, value) => {
            const input = buildDto(UserAdminFilterInput, { [property]: value });

            const errors = await validateDto(input);

            expect(errorProperties(errors)).toEqual([property]);
        });
    });

    describe("UserAdminCreateInput", () => {
        it("accepts a valid input", async () => {
            const input = buildDto(UserAdminCreateInput, {
                ...validCreateValues,
                typeUser: UserType.ADMIN,
            });

            await expect(validateDto(input)).resolves.toHaveLength(0);
        });

        it("inherits the UserCreateInput validations", async () => {
            const input = buildDto(UserAdminCreateInput, {
                ...validCreateValues,
                email: "john@",
                typeUser: UserType.ADMIN,
            });

            const errors = await validateDto(input);

            expect(errorProperties(errors)).toEqual(["email"]);
        });

        it("rejects an invalid user type", async () => {
            const input = buildDto(UserAdminCreateInput, {
                ...validCreateValues,
                typeUser: "INVALID",
            });

            const errors = await validateDto(input);

            expect(errorProperties(errors)).toEqual(["typeUser"]);
        });
    });

    describe("UserAdminUpdateInput", () => {
        it("accepts an empty input because every field is optional", async () => {
            const input = buildDto(UserAdminUpdateInput, {});

            await expect(validateDto(input)).resolves.toHaveLength(0);
        });

        it("inherits the UserUpdateInput validations", async () => {
            const input = buildDto(UserAdminUpdateInput, { username: "John Doe" });

            const errors = await validateDto(input);

            expect(errorProperties(errors)).toEqual(["username"]);
        });

        it("rejects an invalid user type", async () => {
            const input = buildDto(UserAdminUpdateInput, { typeUser: "INVALID" });

            const errors = await validateDto(input);

            expect(errorProperties(errors)).toEqual(["typeUser"]);
        });
    });
});
