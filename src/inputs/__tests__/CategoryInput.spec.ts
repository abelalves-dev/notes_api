import "reflect-metadata";

import { CategoryCreateInput, CategoryFilterInput, CategoryUpdateInput } from "@inputs/CategoryInput";
import { CategoryType } from "@utils/enums/categoryType";
import { validate, ValidationError } from "class-validator";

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

const validId = "f47ac10b-58cc-4372-a567-0e02b2c3d479";

const validCreateValues = {
    name: "Work",
    description: "Work related notes",
    categoryType: CategoryType.NOTE,
};

describe("CategoryInput", () => {
    describe("CategoryCreateInput", () => {
        it("accepts a valid input", async () => {
            const input = buildDto(CategoryCreateInput, validCreateValues);

            await expect(validateDto(input)).resolves.toHaveLength(0);
        });

        it("accepts an input without a description", async () => {
            const input = buildDto(CategoryCreateInput, {
                name: "Work",
                categoryType: CategoryType.NOTE,
            });

            await expect(validateDto(input)).resolves.toHaveLength(0);
        });

        it("accepts a null description", async () => {
            const input = buildDto(CategoryCreateInput, {
                ...validCreateValues,
                description: null,
            });

            await expect(validateDto(input)).resolves.toHaveLength(0);
        });

        it("requires the mandatory fields", async () => {
            const input = buildDto(CategoryCreateInput, {});

            const errors = await validateDto(input);

            expect(errorProperties(errors)).toEqual(["categoryType", "name"]);
        });

        it("accepts a name with exactly 100 characters", async () => {
            const input = buildDto(CategoryCreateInput, {
                ...validCreateValues,
                name: "a".repeat(100),
            });

            await expect(validateDto(input)).resolves.toHaveLength(0);
        });

        it("rejects a name longer than 100 characters", async () => {
            const input = buildDto(CategoryCreateInput, {
                ...validCreateValues,
                name: "a".repeat(101),
            });

            const errors = await validateDto(input);

            expect(errorProperties(errors)).toEqual(["name"]);
            expect(messagesFor(errors, "name")).toContain(
                "Name cannot be greater than 100 characters.",
            );
        });

        it("accepts a description with exactly 255 characters", async () => {
            const input = buildDto(CategoryCreateInput, {
                ...validCreateValues,
                description: "a".repeat(255),
            });

            await expect(validateDto(input)).resolves.toHaveLength(0);
        });

        it("rejects a description longer than 255 characters", async () => {
            const input = buildDto(CategoryCreateInput, {
                ...validCreateValues,
                description: "a".repeat(256),
            });

            const errors = await validateDto(input);

            expect(errorProperties(errors)).toEqual(["description"]);
        });

        it.each([CategoryType.NOTE, CategoryType.TASK])(
            "accepts the category type %s",
            async (categoryType) => {
                const input = buildDto(CategoryCreateInput, { ...validCreateValues, categoryType });

                await expect(validateDto(input)).resolves.toHaveLength(0);
            },
        );

        it("rejects an invalid category type", async () => {
            const input = buildDto(CategoryCreateInput, {
                ...validCreateValues,
                categoryType: "INVALID",
            });

            const errors = await validateDto(input);

            expect(errorProperties(errors)).toEqual(["categoryType"]);
            expect(messagesFor(errors, "categoryType")).toContain(
                "CategoryType must be a valid option: NOTE, TASK.",
            );
        });
    });

    describe("CategoryUpdateInput", () => {
        it("accepts an empty input because every field is optional", async () => {
            const input = buildDto(CategoryUpdateInput, {});

            await expect(validateDto(input)).resolves.toHaveLength(0);
        });

        it("accepts a valid input", async () => {
            const input = buildDto(CategoryUpdateInput, validCreateValues);

            await expect(validateDto(input)).resolves.toHaveLength(0);
        });

        it("accepts null fields", async () => {
            const input = buildDto(CategoryUpdateInput, {
                name: null,
                description: null,
                categoryType: null,
            });

            await expect(validateDto(input)).resolves.toHaveLength(0);
        });

        it.each([
            ["name", "a".repeat(101)],
            ["description", "a".repeat(256)],
            ["categoryType", "INVALID"],
        ])("rejects the invalid %s", async (property, value) => {
            const input = buildDto(CategoryUpdateInput, { [property]: value });

            const errors = await validateDto(input);

            expect(errorProperties(errors)).toEqual([property]);
        });
    });

    describe("CategoryFilterInput", () => {
        it("accepts an empty input because every field is optional", async () => {
            const input = buildDto(CategoryFilterInput, {});

            await expect(validateDto(input)).resolves.toHaveLength(0);
        });

        it("accepts a valid input", async () => {
            const input = buildDto(CategoryFilterInput, {
                limit: 10,
                offset: 0,
                id: validId,
                name: "Work",
                categoryType: CategoryType.NOTE,
            });

            await expect(validateDto(input)).resolves.toHaveLength(0);
        });

        it("accepts null limit and offset", async () => {
            const input = buildDto(CategoryFilterInput, { limit: null, offset: null });

            await expect(validateDto(input)).resolves.toHaveLength(0);
        });

        it("rejects a non-integer limit", async () => {
            const input = buildDto(CategoryFilterInput, { limit: 1.5 });

            const errors = await validateDto(input);

            expect(errorProperties(errors)).toEqual(["limit"]);
            expect(messagesFor(errors, "limit")).toContain("Limit must be an integer.");
        });

        it("rejects a non-integer offset", async () => {
            const input = buildDto(CategoryFilterInput, { offset: "10" });

            const errors = await validateDto(input);

            expect(errorProperties(errors)).toEqual(["offset"]);
            expect(messagesFor(errors, "offset")).toContain("Offset must be an integer.");
        });

        it("rejects an invalid uuid", async () => {
            const input = buildDto(CategoryFilterInput, { id: "not-a-uuid" });

            const errors = await validateDto(input);

            expect(errorProperties(errors)).toEqual(["id"]);
            expect(messagesFor(errors, "id")).toContain("Id must be a valid uuid.");
        });

        it("rejects a uuid that is not version 4", async () => {
            const input = buildDto(CategoryFilterInput, {
                id: "f47ac10b-58cc-1372-a567-0e02b2c3d479",
            });

            const errors = await validateDto(input);

            expect(errorProperties(errors)).toEqual(["id"]);
        });

        it("rejects a name longer than 100 characters", async () => {
            const input = buildDto(CategoryFilterInput, { name: "a".repeat(101) });

            const errors = await validateDto(input);

            expect(errorProperties(errors)).toEqual(["name"]);
            expect(messagesFor(errors, "name")).toContain(
                "Name cannot be greater than 100 characters.",
            );
        });

        it("rejects an invalid category type", async () => {
            const input = buildDto(CategoryFilterInput, { categoryType: "INVALID" });

            const errors = await validateDto(input);

            expect(errorProperties(errors)).toEqual(["categoryType"]);
        });
    });
});
