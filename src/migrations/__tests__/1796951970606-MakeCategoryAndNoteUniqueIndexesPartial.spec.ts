import { QueryRunner, TableIndex } from "typeorm";

import { MakeCategoryAndNoteUniqueIndexesPartial1796951970606 } from "../1796951970606-MakeCategoryAndNoteUniqueIndexesPartial";

type MockedQueryRunner = {
    query: jest.Mock;
    createIndex: jest.Mock;
    dropIndex: jest.Mock;
};

describe("MakeCategoryAndNoteUniqueIndexesPartial1796951970606", () => {
    let migration: MakeCategoryAndNoteUniqueIndexesPartial1796951970606;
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

        migration = new MakeCategoryAndNoteUniqueIndexesPartial1796951970606();
    });

    const runUp = () => migration.up(queryRunner as unknown as QueryRunner);
    const runDown = () => migration.down(queryRunner as unknown as QueryRunner);

    describe("up", () => {
        it("drops the total unique indexes before recreating them", async () => {
            await runUp();

            expect(droppedIndexes()).toEqual([
                ["categories", "idx_category_user_name_unique"],
                ["notes", "idx_note_user_title_unique"],
            ]);
        });

        it("recreates the categories index as partial", async () => {
            await runUp();

            const [table, index] = createdIndexes()[0];

            expect(table).toBe("categories");
            expect(index).toBeInstanceOf(TableIndex);
            expect(index.name).toBe("idx_category_user_name_unique");
            expect(index.columnNames).toEqual(["user_id", "name"]);
            expect(index.isUnique).toBe(true);
            expect(index.where).toBe(`"deleted_at" IS NULL`);
        });

        it("recreates the notes index as partial", async () => {
            await runUp();

            const [table, index] = createdIndexes()[1];

            expect(table).toBe("notes");
            expect(index).toBeInstanceOf(TableIndex);
            expect(index.name).toBe("idx_note_user_title_unique");
            expect(index.columnNames).toEqual(["user_id", "title"]);
            expect(index.isUnique).toBe(true);
            expect(index.where).toBe(`"deleted_at" IS NULL`);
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

        it("drops each old index before creating the partial one", async () => {
            await runUp();

            const firstDropOrder = queryRunner.dropIndex.mock.invocationCallOrder[0];
            const firstCreateOrder = queryRunner.createIndex.mock.invocationCallOrder[0];

            expect(firstDropOrder).toBeLessThan(firstCreateOrder);
        });
    });

    describe("down", () => {
        it("drops the partial indexes", async () => {
            await runDown();

            expect(droppedIndexes()).toEqual([
                ["notes", "idx_note_user_title_unique"],
                ["categories", "idx_category_user_name_unique"],
            ]);
        });

        it("restores the notes index as total", async () => {
            await runDown();

            const [table, index] = createdIndexes()[0];

            expect(table).toBe("notes");
            expect(index.name).toBe("idx_note_user_title_unique");
            expect(index.columnNames).toEqual(["user_id", "title"]);
            expect(index.isUnique).toBe(true);
            expect(index.where).toBeFalsy();
        });

        it("restores the categories index as total", async () => {
            await runDown();

            const [table, index] = createdIndexes()[1];

            expect(table).toBe("categories");
            expect(index.name).toBe("idx_category_user_name_unique");
            expect(index.columnNames).toEqual(["user_id", "name"]);
            expect(index.isUnique).toBe(true);
            expect(index.where).toBeFalsy();
        });

        it("grants the required privileges on both tables", async () => {
            await runDown();

            expect(findQuery("ON TABLE categories")).toBeDefined();
            expect(findQuery("ON TABLE notes")).toBeDefined();
        });
    });
});
