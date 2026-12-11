import { CategoryType } from "@utils/enums/categoryType";
import { QueryRunner, TableColumn } from "typeorm";

import { AddCategoryTypeToCategories1796953798343 } from "../1796953798343-AddCategoryTypeToCategories";

type MockedQueryRunner = {
    query: jest.Mock;
    addColumn: jest.Mock;
    dropColumn: jest.Mock;
};

describe("AddCategoryTypeToCategories1796953798343", () => {
    let migration: AddCategoryTypeToCategories1796953798343;
    let queryRunner: MockedQueryRunner;

    const executedSql = (): string[] => queryRunner.query.mock.calls.map(([sql]) => String(sql));

    const findQuery = (fragment: string): string | undefined =>
        executedSql().find((sql) => sql.includes(fragment));

    beforeEach(() => {
        queryRunner = {
            query: jest.fn().mockResolvedValue(undefined),
            addColumn: jest.fn().mockResolvedValue(undefined),
            dropColumn: jest.fn().mockResolvedValue(undefined),
        };

        migration = new AddCategoryTypeToCategories1796953798343();
    });

    const runUp = () => migration.up(queryRunner as unknown as QueryRunner);
    const runDown = () => migration.down(queryRunner as unknown as QueryRunner);

    describe("up", () => {
        it("adds the category_type column to categories", async () => {
            await runUp();

            expect(queryRunner.addColumn).toHaveBeenCalledTimes(1);

            const [table, column] = queryRunner.addColumn.mock.calls[0] as [string, TableColumn];

            expect(table).toBe("categories");
            expect(column).toBeInstanceOf(TableColumn);
            expect(column.name).toBe("category_type");
            expect(column.type).toBe("enum");
            expect(column.isNullable).toBe(false);
        });

        it("uses the CategoryType enum values", async () => {
            await runUp();

            const [, column] = queryRunner.addColumn.mock.calls[0] as [string, TableColumn];

            expect(column.enum).toEqual(Object.values(CategoryType));
            expect(column.enum).toEqual(["NOTE", "TASK"]);
        });

        it("grants the required privileges to abelalves", async () => {
            await runUp();

            const grant = findQuery("GRANT");

            expect(grant).toBeDefined();
            expect(grant).toContain("SELECT, INSERT, UPDATE, DELETE");
            expect(grant).toContain("ON TABLE categories");
            expect(grant).toContain("TO abelalves");
        });

        it("executes a single query", async () => {
            await runUp();

            expect(queryRunner.query).toHaveBeenCalledTimes(1);
        });
    });

    describe("down", () => {
        it("drops the category_type column", async () => {
            await runDown();

            expect(queryRunner.dropColumn).toHaveBeenCalledTimes(1);
            expect(queryRunner.dropColumn).toHaveBeenCalledWith("categories", "category_type");
        });

        it("grants the required privileges to abelalves", async () => {
            await runDown();

            expect(
                findQuery("GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE categories TO abelalves"),
            ).toBeDefined();
        });

        it("executes a single query", async () => {
            await runDown();

            expect(queryRunner.query).toHaveBeenCalledTimes(1);
        });
    });
});
