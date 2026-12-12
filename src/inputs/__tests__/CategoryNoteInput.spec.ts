import "reflect-metadata";

import { CategoryNoteInput } from "@inputs/CategoryNoteInput";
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

const categoryId = "f47ac10b-58cc-4372-a567-0e02b2c3d479";
const noteId = "9b2f7c1e-4a3d-4e8f-8b6c-1d2e3f4a5b6c";
const nonV4Id = "f47ac10b-58cc-1372-a567-0e02b2c3d479";

describe("CategoryNoteInput", () => {
    it("accepts a valid input", async () => {
        const input = buildDto(CategoryNoteInput, { categoryId, noteId });

        await expect(validateDto(input)).resolves.toHaveLength(0);
    });

    it("requires the mandatory fields", async () => {
        const input = buildDto(CategoryNoteInput, {});

        const errors = await validateDto(input);

        expect(errorProperties(errors)).toEqual(["categoryId", "noteId"]);
    });

    it("rejects an invalid categoryId", async () => {
        const input = buildDto(CategoryNoteInput, { categoryId: "not-a-uuid", noteId });

        const errors = await validateDto(input);

        expect(errorProperties(errors)).toEqual(["categoryId"]);
        expect(messagesFor(errors, "categoryId")).toContain("CategoryId must be a valid uuid.");
    });

    it("rejects a categoryId that is not version 4", async () => {
        const input = buildDto(CategoryNoteInput, { categoryId: nonV4Id, noteId });

        const errors = await validateDto(input);

        expect(errorProperties(errors)).toEqual(["categoryId"]);
    });

    it("rejects an invalid noteId", async () => {
        const input = buildDto(CategoryNoteInput, { categoryId, noteId: "not-a-uuid" });

        const errors = await validateDto(input);

        expect(errorProperties(errors)).toEqual(["noteId"]);
        expect(messagesFor(errors, "noteId")).toContain("NoteId must be a valid uuid.");
    });

    it("rejects a noteId that is not version 4", async () => {
        const input = buildDto(CategoryNoteInput, { categoryId, noteId: nonV4Id });

        const errors = await validateDto(input);

        expect(errorProperties(errors)).toEqual(["noteId"]);
    });

    it("rejects when both fields are invalid", async () => {
        const input = buildDto(CategoryNoteInput, {
            categoryId: "not-a-uuid",
            noteId: "also-not-a-uuid",
        });

        const errors = await validateDto(input);

        expect(errorProperties(errors)).toEqual(["categoryId", "noteId"]);
    });

    it("rejects empty identifiers", async () => {
        const input = buildDto(CategoryNoteInput, { categoryId: "", noteId: "" });

        const errors = await validateDto(input);

        expect(errorProperties(errors)).toEqual(["categoryId", "noteId"]);
    });
});
