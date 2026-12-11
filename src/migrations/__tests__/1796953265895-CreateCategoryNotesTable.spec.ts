import { QueryRunner, Table, TableForeignKey, TableIndex } from "typeorm";

import { CreateCategoryNotesTable1796953265895 } from "../1796953265895-CreateCategoryNotesTable";

type MockedQueryRunner = {
    query: jest.Mock;
    createTable: jest.Mock;
    createIndex: jest.Mock;
    dropIndex: jest.Mock;
    dropTable: jest.Mock;
};

describe("CreateCategoryNotesTable1796953265895", () => {
    let migration: CreateCategoryNotesTable1796953265895;
    let queryRunner: MockedQueryRunner;

    const executedSql = (): string[] => queryRunner.query.mock.calls.map(([sql]) => String(sql));

    const findQuery = (fragment: string): string | undefined =>
        executedSql().find((sql) => sql.includes(fragment));

    const createdIndexes = (): Array<[string, TableIndex]> =>
        queryRunner.createIndex.mock.calls.map((call) => call as [string, TableIndex]);

    beforeEach(() => {
        queryRunner = {
            query: jest.fn().mockResolvedValue(undefined),
            createTable: jest.fn().mockResolvedValue(undefined),
            createIndex: jest.fn().mockResolvedValue(undefined),
            dropIndex: jest.fn().mockResolvedValue(undefined),
            dropTable: jest.fn().mockResolvedValue(undefined),
        };

        migration = new CreateCategoryNotesTable1796953265895();
    });

    const runUp = () => migration.up(queryRunner as unknown as QueryRunner);
    const runDown = () => migration.down(queryRunner as unknown as QueryRunner);

    describe("up", () => {
        it("creates the category_notes table with the expected columns", async () => {
            await runUp();

            expect(queryRunner.createTable).toHaveBeenCalledTimes(1);

            const [table, ifNotExist] = queryRunner.createTable.mock.calls[0] as [Table, boolean];

            expect(table).toBeInstanceOf(Table);
            expect(table.name).toBe("category_notes");
            expect(ifNotExist).toBe(true);

            const columns = Object.fromEntries(
                table.columns.map((column) => [column.name, column]),
            );
            const foreignKeyNames = table.foreignKeys?.map((foreignKey) => foreignKey.name);

            expect(foreignKeyNames).toEqual([
                "fk_category_note_user",
                "fk_category_note_category",
                "fk_category_note_note",
            ]);

            expect(Object.keys(columns)).toEqual([
                "id",
                "user_id",
                "category_id",
                "note_id",
                "created_at",
                "updated_at",
            ]);

            expect(columns.id.type).toBe("uuid");
            expect(columns.id.isPrimary).toBe(true);
            expect(columns.id.default).toBe("uuid_generate_v4()");

            expect(columns.user_id.type).toBe("uuid");
            expect(columns.user_id.isNullable).toBe(false);
            expect(columns.category_id.type).toBe("uuid");
            expect(columns.category_id.isNullable).toBe(false);
            expect(columns.note_id.type).toBe("uuid");
            expect(columns.note_id.isNullable).toBe(false);

            expect(columns.created_at.default).toBe("now()");
            expect(columns.updated_at.default).toBe("now()");
        });

        it.each([
            ["fk_category_note_user", "users", "user_id"],
            ["fk_category_note_category", "categories", "category_id"],
            ["fk_category_note_note", "notes", "note_id"],
        ])("creates the %s foreign key to %s", async (name, referencedTable, column) => {
            await runUp();

            const table = queryRunner.createTable.mock.calls[0][0] as Table;
            const foreignKey = table.foreignKeys?.find((item) => item.name === name);

            expect(foreignKey).toBeInstanceOf(TableForeignKey);
            expect(foreignKey?.columnNames).toEqual([column]);
            expect(foreignKey?.referencedTableName).toBe(referencedTable);
            expect(foreignKey?.referencedColumnNames).toEqual(["id"]);
            expect(foreignKey?.onDelete).toBe("CASCADE");
            expect(foreignKey?.onUpdate).toBe("CASCADE");
        });

        it.each([
            ["idx_category_notes_user_id", "user_id"],
            ["idx_category_notes_category_id", "category_id"],
            ["idx_category_notes_note_id", "note_id"],
        ])("creates the %s index", async (name, column) => {
            await runUp();

            const index = createdIndexes().find(([, item]) => item.name === name);

            expect(index).toBeDefined();
            expect(index?.[0]).toBe("category_notes");
            expect(index?.[1]).toBeInstanceOf(TableIndex);
            expect(index?.[1].columnNames).toEqual([column]);
        });

        it("grants the required privileges to abelalves", async () => {
            await runUp();

            const grant = findQuery("GRANT");

            expect(grant).toBeDefined();
            expect(grant).toContain("SELECT, INSERT, UPDATE, DELETE");
            expect(grant).toContain("ON TABLE category_notes");
            expect(grant).toContain("TO abelalves");
        });

        it("enables and forces row level security on category_notes", async () => {
            await runUp();

            expect(findQuery("ALTER TABLE category_notes ENABLE ROW LEVEL SECURITY")).toBeDefined();
            expect(findQuery("ALTER TABLE category_notes FORCE ROW LEVEL SECURITY")).toBeDefined();
        });

        it.each([
            ["category_notes_owner_select", "FOR SELECT", "USING"],
            ["category_notes_owner_insert", "FOR INSERT", "WITH CHECK"],
            ["category_notes_owner_update", "FOR UPDATE", "USING"],
            ["category_notes_owner_delete", "FOR DELETE", "USING"],
        ])("creates the %s owner-only policy", async (name, operation, clause) => {
            await runUp();

            const policy = findQuery(`CREATE POLICY ${name}`);

            expect(policy).toBeDefined();
            expect(policy).toContain(operation);
            expect(policy).toContain(`${clause} (user_id = current_user_id())`);
        });

        it("checks ownership on update as well", async () => {
            await runUp();

            const policy = findQuery("CREATE POLICY category_notes_owner_update");

            expect(policy).toContain("WITH CHECK (user_id = current_user_id())");
        });
    });

    describe("down", () => {
        it("drops every policy, the indexes and the table", async () => {
            await runDown();

            expect(
                findQuery("DROP POLICY IF EXISTS category_notes_owner_delete ON category_notes"),
            ).toBeDefined();
            expect(
                findQuery("DROP POLICY IF EXISTS category_notes_owner_update ON category_notes"),
            ).toBeDefined();
            expect(
                findQuery("DROP POLICY IF EXISTS category_notes_owner_insert ON category_notes"),
            ).toBeDefined();
            expect(
                findQuery("DROP POLICY IF EXISTS category_notes_owner_select ON category_notes"),
            ).toBeDefined();

            expect(queryRunner.dropIndex).toHaveBeenCalledWith(
                "category_notes",
                "idx_category_notes_note_id",
            );
            expect(queryRunner.dropIndex).toHaveBeenCalledWith(
                "category_notes",
                "idx_category_notes_category_id",
            );
            expect(queryRunner.dropIndex).toHaveBeenCalledWith(
                "category_notes",
                "idx_category_notes_user_id",
            );
            expect(queryRunner.dropTable).toHaveBeenCalledWith("category_notes", true);
        });

        it("drops policies before the table", async () => {
            await runDown();

            const lastPolicyDropIndex = executedSql().reduce(
                (last, sql, index) => (sql.includes("DROP POLICY") ? index : last),
                -1,
            );

            const policyDropOrder = queryRunner.query.mock.invocationCallOrder[lastPolicyDropIndex];
            const tableDropOrder = queryRunner.dropTable.mock.invocationCallOrder[0];

            expect(policyDropOrder).toBeLessThan(tableDropOrder);
        });
    });
});
