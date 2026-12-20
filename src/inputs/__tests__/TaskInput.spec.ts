import "reflect-metadata";

import { CATEGORY_INVALID } from "@config/constatns";
import { TaskPriority } from "@utils/enums/taskPriority";
import { validate, ValidationError } from "class-validator";

import { TaskCreateInput, TaskFilterInput, TaskUpdateInput } from "../TaskInput";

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
    isDone: false,
    title: "My task",
    description: "Some description",
    priority: TaskPriority.MEDIUM,
    categories: validCategories,
};

describe("TaskInput", () => {
    describe("TaskCreateInput", () => {
        it("accepts a valid input", async () => {
            const input = buildDto(TaskCreateInput, validCreateValues);

            await expect(validateDto(input)).resolves.toHaveLength(0);
        });

        it("accepts an input without a description", async () => {
            const input = buildDto(TaskCreateInput, {
                isDone: false,
                title: "My task",
                priority: TaskPriority.LOW,
                categories: validCategories,
            });

            await expect(validateDto(input)).resolves.toHaveLength(0);
        });

        it("accepts a null description", async () => {
            const input = buildDto(TaskCreateInput, { ...validCreateValues, description: null });

            await expect(validateDto(input)).resolves.toHaveLength(0);
        });

        it("applies the default values", () => {
            const input = new TaskCreateInput();

            expect(input.isDone).toBe(false);
            expect(input.priority).toBe(TaskPriority.MEDIUM);
        });

        it("accepts an input with only title and categories because the other fields have defaults", async () => {
            const input = buildDto(TaskCreateInput, {
                title: "My task",
                categories: validCategories,
            });

            expect(input.isDone).toBe(false);
            expect(input.priority).toBe(TaskPriority.MEDIUM);
            await expect(validateDto(input)).resolves.toHaveLength(0);
        });

        it("requires the title and categories", async () => {
            const input = buildDto(TaskCreateInput, {});

            const errors = await validateDto(input);

            expect(errorProperties(errors)).toEqual(["categories", "title"]);
        });

        it("keeps explicitly provided values instead of the defaults", async () => {
            const input = buildDto(TaskCreateInput, {
                ...validCreateValues,
                isDone: true,
                priority: TaskPriority.URGENT,
            });

            expect(input.isDone).toBe(true);
            expect(input.priority).toBe(TaskPriority.URGENT);
            await expect(validateDto(input)).resolves.toHaveLength(0);
        });

        it("rejects a non-boolean isDone", async () => {
            const input = buildDto(TaskCreateInput, { ...validCreateValues, isDone: "true" });

            const errors = await validateDto(input);

            expect(errorProperties(errors)).toEqual(["isDone"]);
            expect(messagesFor(errors, "isDone")).toContain("IsDone is a boolean.");
        });

        it("accepts a title with exactly 255 characters", async () => {
            const input = buildDto(TaskCreateInput, {
                ...validCreateValues,
                title: "a".repeat(255),
            });

            await expect(validateDto(input)).resolves.toHaveLength(0);
        });

        it("rejects a title longer than 255 characters", async () => {
            const input = buildDto(TaskCreateInput, {
                ...validCreateValues,
                title: "a".repeat(256),
            });

            const errors = await validateDto(input);

            expect(errorProperties(errors)).toEqual(["title"]);
            expect(messagesFor(errors, "title")).toContain(
                "Description cannot be greater than 255 characters.",
            );
        });

        it("accepts a description with exactly 512 characters", async () => {
            const input = buildDto(TaskCreateInput, {
                ...validCreateValues,
                description: "a".repeat(512),
            });

            await expect(validateDto(input)).resolves.toHaveLength(0);
        });

        it("rejects a description longer than 512 characters", async () => {
            const input = buildDto(TaskCreateInput, {
                ...validCreateValues,
                description: "a".repeat(513),
            });

            const errors = await validateDto(input);

            expect(errorProperties(errors)).toEqual(["description"]);
            expect(messagesFor(errors, "description")).toContain(
                "Description cannot be greater than 512 characters.",
            );
        });

        it.each([TaskPriority.LOW, TaskPriority.MEDIUM, TaskPriority.HIGH, TaskPriority.URGENT])(
            "accepts the priority %s",
            async (priority) => {
                const input = buildDto(TaskCreateInput, { ...validCreateValues, priority });

                await expect(validateDto(input)).resolves.toHaveLength(0);
            },
        );

        it("rejects an invalid priority", async () => {
            const input = buildDto(TaskCreateInput, { ...validCreateValues, priority: "INVALID" });

            const errors = await validateDto(input);

            expect(errorProperties(errors)).toEqual(["priority"]);
            expect(messagesFor(errors, "priority")).toContain(
                "Priority must be a valid option: LOW, MEDIUM, HIGH, URGENT.",
            );
        });

        it("accepts an empty categories array", async () => {
            const input = buildDto(TaskCreateInput, { ...validCreateValues, categories: [] });

            await expect(validateDto(input)).resolves.toHaveLength(0);
        });

        it("rejects an invalid category uuid", async () => {
            const input = buildDto(TaskCreateInput, {
                ...validCreateValues,
                categories: [validId, "not-a-uuid"],
            });

            const errors = await validateDto(input);

            expect(errorProperties(errors)).toEqual(["categories"]);
            expect(messagesFor(errors, "categories")).toContain(CATEGORY_INVALID);
        });

        it("rejects duplicate categories", async () => {
            const input = buildDto(TaskCreateInput, {
                ...validCreateValues,
                categories: [validId, validId],
            });

            const errors = await validateDto(input);

            expect(errorProperties(errors)).toEqual(["categories"]);
            expect(messagesFor(errors, "categories")).toContain("Category must be unique.");
        });
    });

    describe("TaskUpdateInput", () => {
        it("requires categories", async () => {
            const input = buildDto(TaskUpdateInput, {});

            const errors = await validateDto(input);

            expect(errorProperties(errors)).toEqual(["categories"]);
        });

        it("accepts a valid input", async () => {
            const input = buildDto(TaskUpdateInput, validCreateValues);

            await expect(validateDto(input)).resolves.toHaveLength(0);
        });

        it("accepts null fields", async () => {
            const input = buildDto(TaskUpdateInput, {
                isDone: null,
                title: null,
                description: null,
                priority: null,
                categories: validCategories,
            });

            await expect(validateDto(input)).resolves.toHaveLength(0);
        });

        it("accepts an empty categories array", async () => {
            const input = buildDto(TaskUpdateInput, { categories: [] });

            await expect(validateDto(input)).resolves.toHaveLength(0);
        });

        it("rejects an invalid category uuid", async () => {
            const input = buildDto(TaskUpdateInput, { categories: [validId, "not-a-uuid"] });

            const errors = await validateDto(input);

            expect(errorProperties(errors)).toEqual(["categories"]);
            expect(messagesFor(errors, "categories")).toContain(CATEGORY_INVALID);
        });

        it("rejects duplicate categories", async () => {
            const input = buildDto(TaskUpdateInput, { categories: [validId, validId] });

            const errors = await validateDto(input);

            expect(errorProperties(errors)).toEqual(["categories"]);
            expect(messagesFor(errors, "categories")).toContain("Category must be unique.");
        });

        it.each([
            ["isDone", "true"],
            ["title", "a".repeat(256)],
            ["description", "a".repeat(513)],
            ["priority", "INVALID"],
        ])("rejects the invalid %s", async (property, value) => {
            const input = buildDto(TaskUpdateInput, {
                [property]: value,
                categories: validCategories,
            });

            const errors = await validateDto(input);

            expect(errorProperties(errors)).toEqual([property]);
        });
    });

    describe("TaskFilterInput", () => {
        it("accepts an empty input because every field is optional", async () => {
            const input = buildDto(TaskFilterInput, {});

            await expect(validateDto(input)).resolves.toHaveLength(0);
        });

        it("accepts a valid input", async () => {
            const input = buildDto(TaskFilterInput, {
                limit: 10,
                offset: 0,
                id: validId,
                isDone: true,
                title: "My task",
                priority: TaskPriority.HIGH,
            });

            await expect(validateDto(input)).resolves.toHaveLength(0);
        });

        it("accepts null limit and offset", async () => {
            const input = buildDto(TaskFilterInput, { limit: null, offset: null });

            await expect(validateDto(input)).resolves.toHaveLength(0);
        });

        it("accepts null categories", async () => {
            const input = buildDto(TaskFilterInput, { categories: null });

            await expect(validateDto(input)).resolves.toHaveLength(0);
        });

        it("accepts an empty categories array", async () => {
            const input = buildDto(TaskFilterInput, { categories: [] });

            await expect(validateDto(input)).resolves.toHaveLength(0);
        });

        it("rejects an invalid category uuid", async () => {
            const input = buildDto(TaskFilterInput, { categories: [validId, "not-a-uuid"] });

            const errors = await validateDto(input);

            expect(errorProperties(errors)).toEqual(["categories"]);
            expect(messagesFor(errors, "categories")).toContain(CATEGORY_INVALID);
        });

        it("rejects duplicate categories", async () => {
            const input = buildDto(TaskFilterInput, { categories: [validId, validId] });

            const errors = await validateDto(input);

            expect(errorProperties(errors)).toEqual(["categories"]);
            expect(messagesFor(errors, "categories")).toContain("Category must be unique.");
        });

        it("rejects a non-integer limit", async () => {
            const input = buildDto(TaskFilterInput, { limit: 1.5 });

            const errors = await validateDto(input);

            expect(errorProperties(errors)).toEqual(["limit"]);
            expect(messagesFor(errors, "limit")).toContain("Limit must be an integer.");
        });

        it("rejects a non-integer offset", async () => {
            const input = buildDto(TaskFilterInput, { offset: "10" });

            const errors = await validateDto(input);

            expect(errorProperties(errors)).toEqual(["offset"]);
            expect(messagesFor(errors, "offset")).toContain("Offset must be an integer.");
        });

        it("rejects an invalid uuid", async () => {
            const input = buildDto(TaskFilterInput, { id: "not-a-uuid" });

            const errors = await validateDto(input);

            expect(errorProperties(errors)).toEqual(["id"]);
            expect(messagesFor(errors, "id")).toContain("Id must be a valid uuid.");
        });

        it("rejects a uuid that is not version 4", async () => {
            const input = buildDto(TaskFilterInput, {
                id: "f47ac10b-58cc-1372-a567-0e02b2c3d479",
            });

            const errors = await validateDto(input);

            expect(errorProperties(errors)).toEqual(["id"]);
        });

        it("rejects a non-boolean isDone", async () => {
            const input = buildDto(TaskFilterInput, { isDone: "true" });

            const errors = await validateDto(input);

            expect(errorProperties(errors)).toEqual(["isDone"]);
            expect(messagesFor(errors, "isDone")).toContain("IsDone is a boolean.");
        });

        it("rejects a title longer than 255 characters", async () => {
            const input = buildDto(TaskFilterInput, { title: "a".repeat(256) });

            const errors = await validateDto(input);

            expect(errorProperties(errors)).toEqual(["title"]);
            expect(messagesFor(errors, "title")).toContain(
                "Content cannot be greater than 255 characters.",
            );
        });

        it("rejects an invalid priority", async () => {
            const input = buildDto(TaskFilterInput, { priority: "INVALID" });

            const errors = await validateDto(input);

            expect(errorProperties(errors)).toEqual(["priority"]);
            expect(messagesFor(errors, "priority")).toContain(
                "Priority must be a valid option: LOW, MEDIUM, HIGH, URGENT.",
            );
        });
    });
});
