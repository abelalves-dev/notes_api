import { validate, ValidationError } from "class-validator";

import { IsUsername, isUsername, IsUsernameOrEmail } from "../IsEmailOrUsername";

class UsernameDto {
    @IsUsername()
    value: string;
}

class UsernameOrEmailDto {
    @IsUsernameOrEmail()
    value: string;
}

class CustomUsernameMessageDto {
    @IsUsername({ message: "Custom username message." })
    value: string;
}

class CustomUsernameOrEmailMessageDto {
    @IsUsernameOrEmail({ message: "Custom email or username message." })
    value: string;
}

class NonStringUsernameDto {
    @IsUsername()
    value: unknown;
}

class NonStringUsernameOrEmailDto {
    @IsUsernameOrEmail()
    value: unknown;
}

const messages = (errors: ValidationError[]): string[] =>
    errors.flatMap((error) => Object.values(error.constraints ?? {}));

const validateValue = (dto: object): Promise<ValidationError[]> => validate(dto);

describe("IsUsernameOrEmail", () => {
    describe("isUsername", () => {
        it.each(["john", "john_doe", "john-doe", "john123", "_john", "a1"])(
            "accepts %s",
            (value) => {
                expect(isUsername(value)).toBe(true);
            },
        );

        it.each(["John", "1john", "-john", "john doe", "john@example.com", "john.doe", "j", ""])(
            "rejects %s",
            (value) => {
                expect(isUsername(value)).toBe(false);
            },
        );
    });

    describe("IsUsername", () => {
        it.each(["john", "john_doe", "john-doe", "john123", "_john"])(
            "accepts the valid username %s",
            async (value) => {
                const dto = Object.assign(new UsernameDto(), { value });

                await expect(validateValue(dto)).resolves.toHaveLength(0);
            },
        );

        it.each(["John", "1john", "-john", "john doe", "john@example.com", "j", ""])(
            "rejects the invalid username %s",
            async (value) => {
                const dto = Object.assign(new UsernameDto(), { value });

                const errors = await validateValue(dto);

                expect(errors).toHaveLength(1);
                expect(errors[0].property).toBe("value");
            },
        );

        it("rejects non-string values", async () => {
            const dto = Object.assign(new NonStringUsernameDto(), { value: 123 });

            const errors = await validateValue(dto);

            expect(errors).toHaveLength(1);
        });

        it("uses the default message", async () => {
            const dto = Object.assign(new UsernameDto(), { value: "Invalid" });

            const errors = await validateValue(dto);

            expect(messages(errors)).toContain("Username must be valid.");
        });

        it("uses a custom message when provided", async () => {
            const dto = Object.assign(new CustomUsernameMessageDto(), { value: "Invalid" });

            const errors = await validateValue(dto);

            expect(messages(errors)).toContain("Custom username message.");
        });
    });

    describe("IsUsernameOrEmail", () => {
        it.each(["john", "john_doe", "john-doe", "john123", "_john"])(
            "accepts the valid username %s",
            async (value) => {
                const dto = Object.assign(new UsernameOrEmailDto(), { value });

                await expect(validateValue(dto)).resolves.toHaveLength(0);
            },
        );

        it.each(["john@example.com", "john.doe@example.com", "john.doe+tag@example.co"])(
            "accepts the valid email %s",
            async (value) => {
                const dto = Object.assign(new UsernameOrEmailDto(), { value });

                await expect(validateValue(dto)).resolves.toHaveLength(0);
            },
        );

        it.each(["John", "1john", "-john", "john doe", "john@", "@example.com", "john.doe", ""])(
            "rejects the invalid value %s",
            async (value) => {
                const dto = Object.assign(new UsernameOrEmailDto(), { value });

                const errors = await validateValue(dto);

                expect(errors).toHaveLength(1);
                expect(errors[0].property).toBe("value");
            },
        );

        it("rejects non-string values", async () => {
            const dto = Object.assign(new NonStringUsernameOrEmailDto(), { value: 123 });

            const errors = await validateValue(dto);

            expect(errors).toHaveLength(1);
        });

        it("uses the default message", async () => {
            const dto = Object.assign(new UsernameOrEmailDto(), { value: "Invalid" });

            const errors = await validateValue(dto);

            expect(messages(errors)).toContain("Email or username must be valid.");
        });

        it("uses a custom message when provided", async () => {
            const dto = Object.assign(new CustomUsernameOrEmailMessageDto(), { value: "Invalid" });

            const errors = await validateValue(dto);

            expect(messages(errors)).toContain("Custom email or username message.");
        });
    });
});
