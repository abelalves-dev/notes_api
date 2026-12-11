import { QueryRunner, TableColumn, TableForeignKey, TableIndex } from "typeorm";

import { FixNoteRls1796951242147 } from "../1796951242147-FixNoteRls";

type MockedQueryRunner = {
    query: jest.Mock;
    addColumn: jest.Mock;
    createForeignKey: jest.Mock;
    createIndex: jest.Mock;
    dropIndex: jest.Mock;
    dropForeignKey: jest.Mock;
    dropColumn: jest.Mock;
};

describe("FixNoteRls1796951242147", () => {
    let migration: FixNoteRls1796951242147;
    let queryRunner: MockedQueryRunner;

    const executedSql = (): string[] => queryRunner.query.mock.calls.map(([sql]) => String(sql));

    const findQuery = (fragment: string): string | undefined =>
        executedSql().find((sql) => sql.includes(fragment));

    beforeEach(() => {
        queryRunner = {
            query: jest.fn().mockResolvedValue(undefined),
            addColumn: jest.fn().mockResolvedValue(undefined),
            createForeignKey: jest.fn().mockResolvedValue(undefined),
            createIndex: jest.fn().mockResolvedValue(undefined),
            dropIndex: jest.fn().mockResolvedValue(undefined),
            dropForeignKey: jest.fn().mockResolvedValue(undefined),
            dropColumn: jest.fn().mockResolvedValue(undefined),
        };

        migration = new FixNoteRls1796951242147();
    });

    const runUp = () => migration.up(queryRunner as unknown as QueryRunner);
    const runDown = () => migration.down(queryRunner as unknown as QueryRunner);

    describe("up", () => {
        it("adds the user_id column to notes", async () => {
            await runUp();

            expect(queryRunner.addColumn).toHaveBeenCalledTimes(1);

            const [table, column] = queryRunner.addColumn.mock.calls[0] as [string, TableColumn];

            expect(table).toBe("notes");
            expect(column).toBeInstanceOf(TableColumn);
            expect(column.name).toBe("user_id");
            expect(column.type).toBe("uuid");
            expect(column.isNullable).toBe(false);
        });

        it("creates the foreign key to users", async () => {
            await runUp();

            expect(queryRunner.createForeignKey).toHaveBeenCalledTimes(1);

            const [table, foreignKey] = queryRunner.createForeignKey.mock.calls[0] as [
                string,
                TableForeignKey,
            ];

            expect(table).toBe("notes");
            expect(foreignKey).toBeInstanceOf(TableForeignKey);
            expect(foreignKey.name).toBe("fk_note_user");
            expect(foreignKey.columnNames).toEqual(["user_id"]);
            expect(foreignKey.referencedTableName).toBe("users");
            expect(foreignKey.referencedColumnNames).toEqual(["id"]);
            expect(foreignKey.onDelete).toBe("CASCADE");
            expect(foreignKey.onUpdate).toBe("CASCADE");
        });

        it("creates an index on user_id", async () => {
            await runUp();

            expect(queryRunner.createIndex).toHaveBeenCalledTimes(1);

            const [table, index] = queryRunner.createIndex.mock.calls[0] as [string, TableIndex];

            expect(table).toBe("notes");
            expect(index).toBeInstanceOf(TableIndex);
            expect(index.name).toBe("idx_note_user_id");
            expect(index.columnNames).toEqual(["user_id"]);
        });

        it("grants the required privileges to abelalves", async () => {
            await runUp();

            const grant = findQuery("GRANT");

            expect(grant).toBeDefined();
            expect(grant).toContain("SELECT, INSERT, UPDATE, DELETE");
            expect(grant).toContain("ON TABLE notes");
            expect(grant).toContain("TO abelalves");
        });

        it("drops the previous policies", async () => {
            await runUp();

            expect(findQuery("DROP POLICY IF EXISTS notes_authenticated_select")).toBeDefined();
            expect(findQuery("DROP POLICY IF EXISTS notes_authenticated_insert")).toBeDefined();
            expect(findQuery("DROP POLICY IF EXISTS notes_authenticated_update")).toBeDefined();
            expect(findQuery("DROP POLICY IF EXISTS notes_authenticated_delete")).toBeDefined();
        });

        it.each([
            ["notes_owner_select", "FOR SELECT", "USING"],
            ["notes_owner_insert", "FOR INSERT", "WITH CHECK"],
            ["notes_owner_update", "FOR UPDATE", "USING"],
            ["notes_owner_delete", "FOR DELETE", "USING"],
        ])("creates the %s owner-only policy", async (name, operation, clause) => {
            await runUp();

            const policy = findQuery(`CREATE POLICY ${name}`);

            expect(policy).toBeDefined();
            expect(policy).toContain(operation);
            expect(policy).toContain(`${clause} (user_id = current_user_id())`);
        });

        it("checks ownership on update as well", async () => {
            await runUp();

            const policy = findQuery("CREATE POLICY notes_owner_update");

            expect(policy).toContain("WITH CHECK (user_id = current_user_id())");
        });
    });

    describe("down", () => {
        it("drops the owner-only policies", async () => {
            await runDown();

            expect(findQuery("DROP POLICY IF EXISTS notes_owner_select")).toBeDefined();
            expect(findQuery("DROP POLICY IF EXISTS notes_owner_insert")).toBeDefined();
            expect(findQuery("DROP POLICY IF EXISTS notes_owner_update")).toBeDefined();
            expect(findQuery("DROP POLICY IF EXISTS notes_owner_delete")).toBeDefined();
        });

        it("restores the previous authentication-only policies", async () => {
            await runDown();

            expect(findQuery("CREATE POLICY notes_authenticated_select")).toBeDefined();
            expect(findQuery("CREATE POLICY notes_authenticated_insert")).toBeDefined();
            expect(findQuery("CREATE POLICY notes_authenticated_update")).toBeDefined();
            expect(findQuery("CREATE POLICY notes_authenticated_delete")).toBeDefined();
            expect(findQuery("CREATE POLICY notes_authenticated_select")).toContain(
                "current_user_id() IS NOT NULL",
            );
        });

        it("removes the index, the foreign key and the column", async () => {
            await runDown();

            expect(queryRunner.dropIndex).toHaveBeenCalledWith("notes", "idx_note_user_id");
            expect(queryRunner.dropForeignKey).toHaveBeenCalledWith("notes", "fk_note_user");
            expect(queryRunner.dropColumn).toHaveBeenCalledWith("notes", "user_id");
        });

        it("drops the column only after restoring the previous policies", async () => {
            await runDown();

            const restorePolicyIndex = executedSql().findIndex((sql) =>
                sql.includes("CREATE POLICY notes_authenticated_select"),
            );
            const restorePolicyOrder =
                queryRunner.query.mock.invocationCallOrder[restorePolicyIndex];
            const columnDropOrder = queryRunner.dropColumn.mock.invocationCallOrder[0];

            expect(restorePolicyOrder).toBeLessThan(columnDropOrder);
        });

        it("grants the required privileges to abelalves", async () => {
            await runDown();

            expect(
                findQuery("GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE notes TO abelalves"),
            ).toBeDefined();
        });
    });
});
