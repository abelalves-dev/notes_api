import "reflect-metadata";

import { CategoryTaskInput } from "@inputs/CategoryTaskInput";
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
const taskId = "9b2f7c1e-4a3d-4e8f-8b6c-1d2e3f4a5b6c";
const nonV4Id = "f47ac10b-58cc-1372-a567-0e02b2c3d479";

describe("CategoryTaskInput", () => {
    it("accepts a valid input", async () => {
        const input = buildDto(CategoryTaskInput, { categoryId, taskId });

        await expect(validateDto(input)).resolves.toHaveLength(0);
    });

    it("requires the mandatory fields", async () => {
        const input = buildDto(CategoryTaskInput, {});

        const errors = await validateDto(input);

        expect(errorProperties(errors)).toEqual(["categoryId", "taskId"]);
    });

    it("rejects an invalid categoryId", async () => {
        const input = buildDto(CategoryTaskInput, { categoryId: "not-a-uuid", taskId });

        const errors = await validateDto(input);

        expect(errorProperties(errors)).toEqual(["categoryId"]);
        expect(messagesFor(errors, "categoryId")).toContain("CategoryId must be a valid uuid.");
    });

    it("rejects a categoryId that is not version 4", async () => {
        const input = buildDto(CategoryTaskInput, { categoryId: nonV4Id, taskId });

        const errors = await validateDto(input);

        expect(errorProperties(errors)).toEqual(["categoryId"]);
    });

    it("rejects an invalid taskId", async () => {
        const input = buildDto(CategoryTaskInput, { categoryId, taskId: "not-a-uuid" });

        const errors = await validateDto(input);

        expect(errorProperties(errors)).toEqual(["taskId"]);
        expect(messagesFor(errors, "taskId")).toContain("TaskId must be a valid uuid.");
    });

    it("rejects a taskId that is not version 4", async () => {
        const input = buildDto(CategoryTaskInput, { categoryId, taskId: nonV4Id });

        const errors = await validateDto(input);

        expect(errorProperties(errors)).toEqual(["taskId"]);
    });

    it("rejects when both fields are invalid", async () => {
        const input = buildDto(CategoryTaskInput, {
            categoryId: "not-a-uuid",
            taskId: "also-not-a-uuid",
        });

        const errors = await validateDto(input);

        expect(errorProperties(errors)).toEqual(["categoryId", "taskId"]);
    });

    it("rejects empty identifiers", async () => {
        const input = buildDto(CategoryTaskInput, { categoryId: "", taskId: "" });

        const errors = await validateDto(input);

        expect(errorProperties(errors)).toEqual(["categoryId", "taskId"]);
    });
});
