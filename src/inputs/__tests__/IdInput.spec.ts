import "reflect-metadata";

import { validate, ValidationError } from "class-validator";

import { IdInput } from "../IdInput";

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

const id = "9b2f7c1e-4a3d-4e8f-8b6c-1d2e3f4a5b6c";
const nonV4Id = "f47ac10b-58cc-1372-a567-0e02b2c3d479";

describe("IdInput", () => {
    it("accepts a valid input", async () => {
        const input = buildDto(IdInput, { id });

        await expect(validateDto(input)).resolves.toHaveLength(0);
    });

    it("requires the mandatory fields", async () => {
        const input = buildDto(IdInput, {});

        const errors = await validateDto(input);

        expect(errorProperties(errors)).toEqual(["id"]);
    });

    it("rejects a id that is not version 4", async () => {
        const input = buildDto(IdInput, { id: nonV4Id });

        const errors = await validateDto(input);

        expect(errorProperties(errors)).toEqual(["id"]);
    });

    it("rejects an invalid id", async () => {
        const input = buildDto(IdInput, { id: "not-a-uuid" });

        const errors = await validateDto(input);

        expect(errorProperties(errors)).toEqual(["id"]);
        expect(messagesFor(errors, "id")).toContain("Id must be a valid uuid.");
    });

    it("rejects empty identifier", async () => {
        const input = buildDto(IdInput, { id: "" });

        const errors = await validateDto(input);

        expect(errorProperties(errors)).toEqual(["id"]);
    });
});
