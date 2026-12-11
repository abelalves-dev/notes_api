import { QueryRunner, TableIndex } from "typeorm";

import { MakeCategoryAndNoteIndexesComposite1796951548238 } from "../1796951548238-MakeCategoryAndNoteIndexesComposite";

type MockedQueryRunner = {
    query: jest.Mock;
    createIndex: jest.Mock;
    dropIndex: jest.Mock;
};

describe("MakeCategoryAndNoteIndexesComposite1796951548238", () => {
    let migration: MakeCategoryAndNoteIndexesComposite1796951548238;
    let queryRunner: MockedQueryRunner;

    const executedSql = (): string[] => queryRunner.query.mock.calls.map(([sql]) => String(sql));

    const findQuery = (fragment: string): string | undefined =>
        executedSql().find((sql) => sql.includes(fragment));

    const createdIndexes = (): Array<[string, TableIndex]> =>
        queryRunner.createIndex.mock.calls.map((call) => call as [string, TableIndex]);

    const droppedIndexes = (): Array<[string, string]> =>
        queryRunner.dropIndex.mock.calls.map((call) => call as [string, string]);

    beforeEach(() => {
        queryRunner = {
            query: jest.fn().mockResolvedValue(undefined),
            createIndex: jest.fn().mockResolvedValue(undefined),
            dropIndex: jest.fn().mockResolvedValue(undefined),
        };

        migration = new MakeCategoryAndNoteIndexesComposite1796951548238();
    });

    const runUp = () => migration.up(queryRunner as unknown as QueryRunner);
    const runDown = () => migration.down(queryRunner as unknown as QueryRunner);

    describe("up", () => {
        it("drops the global unique indexes", async () => {
            await runUp();

            expect(droppedIndexes()).toEqual([
                ["categories", "idx_category_name_unique"],
                ["notes", "idx_note_title_unique"],
            ]);
        });

        it("creates a composite unique index on categories", async () => {
            await runUp();

            const [table, index] = createdIndexes()[0];

            expect(table).toBe("categories");
            expect(index).toBeInstanceOf(TableIndex);
            expect(index.name).toBe("idx_category_user_name_unique");
            expect(index.columnNames).toEqual(["user_id", "name"]);
            expect(index.isUnique).toBe(true);
        });

        it("creates a composite unique index on notes", async () => {
            await runUp();

            const [table, index] = createdIndexes()[1];

            expect(table).toBe("notes");
            expect(index).toBeInstanceOf(TableIndex);
            expect(index.name).toBe("idx_note_user_title_unique");
            expect(index.columnNames).toEqual(["user_id", "title"]);
            expect(index.isUnique).toBe(true);
        });

        it("creates exactly one index per table", async () => {
            await runUp();

            expect(queryRunner.createIndex).toHaveBeenCalledTimes(2);
            expect(createdIndexes().map(([table]) => table)).toEqual(["categories", "notes"]);
        });

        it("grants the required privileges on both tables", async () => {
            await runUp();

            expect(
                findQuery("GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE categories TO abelalves"),
            ).toBeDefined();
            expect(
                findQuery("GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE notes TO abelalves"),
            ).toBeDefined();
        });

        it("drops each old index before creating the new one", async () => {
            await runUp();

            const firstDropOrder = queryRunner.dropIndex.mock.invocationCallOrder[0];
            const firstCreateOrder = queryRunner.createIndex.mock.invocationCallOrder[0];

            expect(firstDropOrder).toBeLessThan(firstCreateOrder);
        });
    });

    describe("down", () => {
        it("drops the composite indexes", async () => {
            await runDown();

            expect(droppedIndexes()).toEqual([
                ["notes", "idx_note_user_title_unique"],
                ["categories", "idx_category_user_name_unique"],
            ]);
        });

        it("restores the global unique index on notes", async () => {
            await runDown();

            const [table, index] = createdIndexes()[0];

            expect(table).toBe("notes");
            expect(index.name).toBe("idx_note_title_unique");
            expect(index.columnNames).toEqual(["title"]);
            expect(index.isUnique).toBe(true);
        });

        it("restores the global unique index on categories", async () => {
            await runDown();

            const [table, index] = createdIndexes()[1];

            expect(table).toBe("categories");
            expect(index.name).toBe("idx_category_name_unique");
            expect(index.columnNames).toEqual(["name"]);
            expect(index.isUnique).toBe(true);
        });

        it("grants the required privileges on both tables", async () => {
            await runDown();

            expect(findQuery("ON TABLE categories")).toBeDefined();
            expect(findQuery("ON TABLE notes")).toBeDefined();
        });
    });
});
