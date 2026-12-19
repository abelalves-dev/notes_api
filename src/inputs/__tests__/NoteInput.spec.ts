import "reflect-metadata";

import { CATEGORY_INVALID } from "@config/constatns";
import { validate, ValidationError } from "class-validator";

import { NoteCreateInput, NoteFilterInput, NoteUpdateInput } from "../NoteInput";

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
const otherValidId = "9b2f8a1e-3c4d-4e5f-8a9b-0c1d2e3f4a5b";

const validCategories = [validId, otherValidId];

const validCreateValues = {
    title: "My note",
    content: "Some content",
    categories: validCategories,
};

describe("NoteInput", () => {
    describe("NoteCreateInput", () => {
        it("accepts a valid input", async () => {
            const input = buildDto(NoteCreateInput, validCreateValues);

            await expect(validateDto(input)).resolves.toHaveLength(0);
        });

        it("accepts an input without content", async () => {
            const input = buildDto(NoteCreateInput, {
                title: "My note",
                categories: validCategories,
            });

            await expect(validateDto(input)).resolves.toHaveLength(0);
        });

        it("accepts a null content", async () => {
            const input = buildDto(NoteCreateInput, { ...validCreateValues, content: null });

            await expect(validateDto(input)).resolves.toHaveLength(0);
        });

        it("requires the title and categories", async () => {
            const input = buildDto(NoteCreateInput, {});

            const errors = await validateDto(input);

            expect(errorProperties(errors)).toEqual(["categories", "title"]);
        });

        it("accepts an empty categories array", async () => {
            const input = buildDto(NoteCreateInput, { ...validCreateValues, categories: [] });

            await expect(validateDto(input)).resolves.toHaveLength(0);
        });

        it("rejects an invalid category uuid", async () => {
            const input = buildDto(NoteCreateInput, {
                ...validCreateValues,
                categories: [validId, "not-a-uuid"],
            });

            const errors = await validateDto(input);

            expect(errorProperties(errors)).toEqual(["categories"]);
            expect(messagesFor(errors, "categories")).toContain(CATEGORY_INVALID);
        });

        it("rejects duplicate categories", async () => {
            const input = buildDto(NoteCreateInput, {
                ...validCreateValues,
                categories: [validId, validId],
            });

            const errors = await validateDto(input);

            expect(errorProperties(errors)).toEqual(["categories"]);
            expect(messagesFor(errors, "categories")).toContain("Category must be unique.");
        });

        it("accepts a title with exactly 255 characters", async () => {
            const input = buildDto(NoteCreateInput, {
                ...validCreateValues,
                title: "a".repeat(255),
            });

            await expect(validateDto(input)).resolves.toHaveLength(0);
        });

        it("rejects a title longer than 255 characters", async () => {
            const input = buildDto(NoteCreateInput, {
                ...validCreateValues,
                title: "a".repeat(256),
            });

            const errors = await validateDto(input);

            expect(errorProperties(errors)).toEqual(["title"]);
            expect(messagesFor(errors, "title")).toContain(
                "Content cannot be greater than 255 characters.",
            );
        });

        it("accepts a content with exactly 5000 characters", async () => {
            const input = buildDto(NoteCreateInput, {
                ...validCreateValues,
                content: "a".repeat(5000),
            });

            await expect(validateDto(input)).resolves.toHaveLength(0);
        });

        it("rejects a content longer than 5000 characters", async () => {
            const input = buildDto(NoteCreateInput, {
                ...validCreateValues,
                content: "a".repeat(5001),
            });

            const errors = await validateDto(input);

            expect(errorProperties(errors)).toEqual(["content"]);
            expect(messagesFor(errors, "content")).toContain(
                "Content cannot be greater than 5000 characters.",
            );
        });
    });

    describe("NoteUpdateInput", () => {
        it("requires categories", async () => {
            const input = buildDto(NoteUpdateInput, {});

            const errors = await validateDto(input);

            expect(errorProperties(errors)).toEqual(["categories"]);
        });

        it("accepts a valid input", async () => {
            const input = buildDto(NoteUpdateInput, validCreateValues);

            await expect(validateDto(input)).resolves.toHaveLength(0);
        });

        it("accepts null title and content", async () => {
            const input = buildDto(NoteUpdateInput, {
                title: null,
                content: null,
                categories: validCategories,
            });

            await expect(validateDto(input)).resolves.toHaveLength(0);
        });

        it("accepts valid categories", async () => {
            const input = buildDto(NoteUpdateInput, { categories: validCategories });

            await expect(validateDto(input)).resolves.toHaveLength(0);
        });

        it("accepts an empty categories array", async () => {
            const input = buildDto(NoteUpdateInput, { categories: [] });

            await expect(validateDto(input)).resolves.toHaveLength(0);
        });

        it("rejects an invalid category uuid", async () => {
            const input = buildDto(NoteUpdateInput, { categories: [validId, "not-a-uuid"] });

            const errors = await validateDto(input);

            expect(errorProperties(errors)).toEqual(["categories"]);
            expect(messagesFor(errors, "categories")).toContain(CATEGORY_INVALID);
        });

        it("rejects duplicate categories", async () => {
            const input = buildDto(NoteUpdateInput, { categories: [validId, validId] });

            const errors = await validateDto(input);

            expect(errorProperties(errors)).toEqual(["categories"]);
            expect(messagesFor(errors, "categories")).toContain("Category must be unique.");
        });

        it.each([
            ["title", "a".repeat(256)],
            ["content", "a".repeat(5001)],
        ])("rejects the invalid %s", async (property, value) => {
            const input = buildDto(NoteUpdateInput, {
                [property]: value,
                categories: validCategories,
            });

            const errors = await validateDto(input);

            expect(errorProperties(errors)).toEqual([property]);
        });
    });

    describe("NoteFilterInput", () => {
        it("accepts an empty input because every field is optional", async () => {
            const input = buildDto(NoteFilterInput, {});

            await expect(validateDto(input)).resolves.toHaveLength(0);
        });

        it("accepts a valid input", async () => {
            const input = buildDto(NoteFilterInput, {
                limit: 10,
                offset: 0,
                id: validId,
                title: "My note",
                categories: validCategories,
            });

            await expect(validateDto(input)).resolves.toHaveLength(0);
        });

        it("accepts null limit, offset and categories", async () => {
            const input = buildDto(NoteFilterInput, {
                limit: null,
                offset: null,
                categories: null,
            });

            await expect(validateDto(input)).resolves.toHaveLength(0);
        });

        it("accepts an empty categories array", async () => {
            const input = buildDto(NoteFilterInput, { categories: [] });

            await expect(validateDto(input)).resolves.toHaveLength(0);
        });

        it("rejects an invalid category uuid", async () => {
            const input = buildDto(NoteFilterInput, { categories: [validId, "not-a-uuid"] });

            const errors = await validateDto(input);

            expect(errorProperties(errors)).toEqual(["categories"]);
            expect(messagesFor(errors, "categories")).toContain(CATEGORY_INVALID);
        });

        it("rejects duplicate categories", async () => {
            const input = buildDto(NoteFilterInput, { categories: [validId, validId] });

            const errors = await validateDto(input);

            expect(errorProperties(errors)).toEqual(["categories"]);
            expect(messagesFor(errors, "categories")).toContain("Category must be unique.");
        });

        it("rejects a non-integer limit", async () => {
            const input = buildDto(NoteFilterInput, { limit: 1.5 });

            const errors = await validateDto(input);

            expect(errorProperties(errors)).toEqual(["limit"]);
            expect(messagesFor(errors, "limit")).toContain("Limit must be an integer.");
        });

        it("rejects a non-integer offset", async () => {
            const input = buildDto(NoteFilterInput, { offset: "10" });

            const errors = await validateDto(input);

            expect(errorProperties(errors)).toEqual(["offset"]);
            expect(messagesFor(errors, "offset")).toContain("Offset must be an integer.");
        });

        it("rejects an invalid uuid", async () => {
            const input = buildDto(NoteFilterInput, { id: "not-a-uuid" });

            const errors = await validateDto(input);

            expect(errorProperties(errors)).toEqual(["id"]);
            expect(messagesFor(errors, "id")).toContain("Id must be a valid uuid.");
        });

        it("rejects a uuid that is not version 4", async () => {
            const input = buildDto(NoteFilterInput, {
                id: "f47ac10b-58cc-1372-a567-0e02b2c3d479",
            });

            const errors = await validateDto(input);

            expect(errorProperties(errors)).toEqual(["id"]);
        });

        it("rejects a title longer than 255 characters", async () => {
            const input = buildDto(NoteFilterInput, { title: "a".repeat(256) });

            const errors = await validateDto(input);

            expect(errorProperties(errors)).toEqual(["title"]);
            expect(messagesFor(errors, "title")).toContain(
                "Content cannot be greater than 255 characters.",
            );
        });
    });
});
