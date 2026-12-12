import "reflect-metadata";

import { TaskLinkInput } from "@inputs/TaskLinkInput";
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

const taskOneId = "f47ac10b-58cc-4372-a567-0e02b2c3d479";
const taskTwoId = "9b2f7c1e-4a3d-4e8f-8b6c-1d2e3f4a5b6c";
const nonV4Id = "f47ac10b-58cc-1372-a567-0e02b2c3d479";

describe("TaskLinkInput", () => {
    it("accepts a valid input", async () => {
        const input = buildDto(TaskLinkInput, { taskOneId, taskTwoId });

        await expect(validateDto(input)).resolves.toHaveLength(0);
    });

    it("requires the mandatory fields", async () => {
        const input = buildDto(TaskLinkInput, {});

        const errors = await validateDto(input);

        expect(errorProperties(errors)).toEqual(["taskOneId", "taskTwoId"]);
    });

    it("rejects an invalid taskOneId", async () => {
        const input = buildDto(TaskLinkInput, { taskOneId: "not-a-uuid", taskTwoId });

        const errors = await validateDto(input);

        expect(errorProperties(errors)).toEqual(["taskOneId"]);
        expect(messagesFor(errors, "taskOneId")).toContain("TaskOneId must be a valid uuid.");
    });

    it("rejects a taskOneId that is not version 4", async () => {
        const input = buildDto(TaskLinkInput, { taskOneId: nonV4Id, taskTwoId });

        const errors = await validateDto(input);

        expect(errorProperties(errors)).toEqual(["taskOneId"]);
    });

    it("rejects an invalid taskTwoId", async () => {
        const input = buildDto(TaskLinkInput, { taskOneId, taskTwoId: "not-a-uuid" });

        const errors = await validateDto(input);

        expect(errorProperties(errors)).toEqual(["taskTwoId"]);
        expect(messagesFor(errors, "taskTwoId")).toContain("TaskTwoId must be a valid uuid.");
    });

    it("rejects a taskTwoId that is not version 4", async () => {
        const input = buildDto(TaskLinkInput, { taskOneId, taskTwoId: nonV4Id });

        const errors = await validateDto(input);

        expect(errorProperties(errors)).toEqual(["taskTwoId"]);
    });

    it("rejects when both fields are invalid", async () => {
        const input = buildDto(TaskLinkInput, {
            taskOneId: "not-a-uuid",
            taskTwoId: "also-not-a-uuid",
        });

        const errors = await validateDto(input);

        expect(errorProperties(errors)).toEqual(["taskOneId", "taskTwoId"]);
    });

    it("rejects empty identifiers", async () => {
        const input = buildDto(TaskLinkInput, { taskOneId: "", taskTwoId: "" });

        const errors = await validateDto(input);

        expect(errorProperties(errors)).toEqual(["taskOneId", "taskTwoId"]);
    });
});
