import { QueryRunner, Table, TableIndex } from "typeorm";

import { CreateNotesTable1796949522643 } from "../1796949522643-CreateNotesTable";

type MockedQueryRunner = {
    query: jest.Mock;
    createTable: jest.Mock;
    createIndex: jest.Mock;
    dropIndex: jest.Mock;
    dropTable: jest.Mock;
};

describe("CreateNotesTable1796949522643", () => {
    let migration: CreateNotesTable1796949522643;
    let queryRunner: MockedQueryRunner;

    const executedSql = (): string[] => queryRunner.query.mock.calls.map(([sql]) => String(sql));

    const findQuery = (fragment: string): string | undefined =>
        executedSql().find((sql) => sql.includes(fragment));

    beforeEach(() => {
        queryRunner = {
            query: jest.fn().mockResolvedValue(undefined),
            createTable: jest.fn().mockResolvedValue(undefined),
            createIndex: jest.fn().mockResolvedValue(undefined),
            dropIndex: jest.fn().mockResolvedValue(undefined),
            dropTable: jest.fn().mockResolvedValue(undefined),
        };

        migration = new CreateNotesTable1796949522643();
    });

    const runUp = () => migration.up(queryRunner as unknown as QueryRunner);
    const runDown = () => migration.down(queryRunner as unknown as QueryRunner);

    describe("up", () => {
        it("creates the notes table with the expected columns", async () => {
            await runUp();

            expect(queryRunner.createTable).toHaveBeenCalledTimes(1);

            const [table, ifNotExist] = queryRunner.createTable.mock.calls[0] as [Table, boolean];

            expect(table).toBeInstanceOf(Table);
            expect(table.name).toBe("notes");
            expect(ifNotExist).toBe(true);

            const columns = Object.fromEntries(
                table.columns.map((column) => [column.name, column]),
            );

            expect(Object.keys(columns)).toEqual([
                "id",
                "title",
                "content",
                "created_at",
                "updated_at",
                "deleted_at",
            ]);

            expect(columns.id.type).toBe("uuid");
            expect(columns.id.isPrimary).toBe(true);
            expect(columns.id.default).toBe("uuid_generate_v4()");

            expect(columns.title.type).toBe("varchar");
            expect(columns.title.length).toBe("255");
            expect(columns.title.isNullable).toBe(false);

            expect(columns.content.type).toBe("text");
            expect(columns.content.isNullable).toBe(true);

            expect(columns.created_at.default).toBe("now()");
            expect(columns.updated_at.default).toBe("now()");
            expect(columns.deleted_at.isNullable).toBe(true);
        });

        it("creates the unique index on title", async () => {
            await runUp();

            expect(queryRunner.createIndex).toHaveBeenCalledTimes(1);

            const [tableName, index] = queryRunner.createIndex.mock.calls[0] as [
                string,
                TableIndex,
            ];

            expect(tableName).toBe("notes");
            expect(index).toBeInstanceOf(TableIndex);
            expect(index.name).toBe("idx_note_title_unique");
            expect(index.columnNames).toEqual(["title"]);
            expect(index.isUnique).toBe(true);
        });

        it("grants the required privileges to abelalves", async () => {
            await runUp();

            const grant = findQuery("GRANT");

            expect(grant).toBeDefined();
            expect(grant).toContain("SELECT, INSERT, UPDATE, DELETE");
            expect(grant).toContain("ON TABLE notes");
            expect(grant).toContain("TO abelalves");
        });

        it("enables and forces row level security on notes", async () => {
            await runUp();

            expect(findQuery("ALTER TABLE notes ENABLE ROW LEVEL SECURITY")).toBeDefined();
            expect(findQuery("ALTER TABLE notes FORCE ROW LEVEL SECURITY")).toBeDefined();
        });

        it.each([
            ["notes_authenticated_select", "FOR SELECT", "USING (current_user_id() IS NOT NULL)"],
            [
                "notes_authenticated_insert",
                "FOR INSERT",
                "WITH CHECK (current_user_id() IS NOT NULL)",
            ],
            ["notes_authenticated_update", "FOR UPDATE", "USING (current_user_id() IS NOT NULL)"],
            ["notes_authenticated_delete", "FOR DELETE", "USING (current_user_id() IS NOT NULL)"],
        ])(
            "creates the %s policy restricted to authenticated users",
            async (name, operation, restriction) => {
                await runUp();

                const policy = findQuery(`CREATE POLICY ${name}`);

                expect(policy).toBeDefined();
                expect(policy).toContain(operation);
                expect(policy).toContain(restriction);
            },
        );

        it("requires authentication when updating notes", async () => {
            await runUp();

            const policy = findQuery("CREATE POLICY notes_authenticated_update");

            expect(policy).toContain("WITH CHECK (current_user_id() IS NOT NULL)");
        });
    });

    describe("down", () => {
        it("drops every policy, the index and the table", async () => {
            await runDown();

            expect(
                findQuery("DROP POLICY IF EXISTS notes_authenticated_delete ON notes"),
            ).toBeDefined();
            expect(
                findQuery("DROP POLICY IF EXISTS notes_authenticated_update ON notes"),
            ).toBeDefined();
            expect(
                findQuery("DROP POLICY IF EXISTS notes_authenticated_insert ON notes"),
            ).toBeDefined();
            expect(
                findQuery("DROP POLICY IF EXISTS notes_authenticated_select ON notes"),
            ).toBeDefined();

            expect(queryRunner.dropIndex).toHaveBeenCalledWith("notes", "idx_note_title_unique");
            expect(queryRunner.dropTable).toHaveBeenCalledWith("notes", true);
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
