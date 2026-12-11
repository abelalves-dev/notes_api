import { QueryRunner, TableColumn, TableForeignKey, TableIndex } from "typeorm";

import { FixCategoryRls1796950725459 } from "../1796950725459-FixCategoryRls";

type MockedQueryRunner = {
    query: jest.Mock;
    addColumn: jest.Mock;
    createForeignKey: jest.Mock;
    createIndex: jest.Mock;
    dropIndex: jest.Mock;
    dropForeignKey: jest.Mock;
    dropColumn: jest.Mock;
};

describe("FixCategoryRls1796950725459", () => {
    let migration: FixCategoryRls1796950725459;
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

        migration = new FixCategoryRls1796950725459();
    });

    const runUp = () => migration.up(queryRunner as unknown as QueryRunner);
    const runDown = () => migration.down(queryRunner as unknown as QueryRunner);

    describe("up", () => {
        it("adds the user_id column to categories", async () => {
            await runUp();

            expect(queryRunner.addColumn).toHaveBeenCalledTimes(1);

            const [table, column] = queryRunner.addColumn.mock.calls[0] as [string, TableColumn];

            expect(table).toBe("categories");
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

            expect(table).toBe("categories");
            expect(foreignKey).toBeInstanceOf(TableForeignKey);
            expect(foreignKey.name).toBe("fk_category_user");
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

            expect(table).toBe("categories");
            expect(index).toBeInstanceOf(TableIndex);
            expect(index.name).toBe("idx_category_user_id");
            expect(index.columnNames).toEqual(["user_id"]);
        });

        it("grants the required privileges to abelalves", async () => {
            await runUp();

            const grant = findQuery("GRANT");

            expect(grant).toBeDefined();
            expect(grant).toContain("SELECT, INSERT, UPDATE, DELETE");
            expect(grant).toContain("ON TABLE categories");
            expect(grant).toContain("TO abelalves");
        });

        it("drops the previous policies", async () => {
            await runUp();

            expect(
                findQuery("DROP POLICY IF EXISTS categories_authenticated_select"),
            ).toBeDefined();
            expect(
                findQuery("DROP POLICY IF EXISTS categories_authenticated_insert"),
            ).toBeDefined();
            expect(
                findQuery("DROP POLICY IF EXISTS categories_authenticated_update"),
            ).toBeDefined();
            expect(
                findQuery("DROP POLICY IF EXISTS categories_authenticated_delete"),
            ).toBeDefined();
        });

        it.each([
            ["categories_owner_select", "FOR SELECT", "USING"],
            ["categories_owner_insert", "FOR INSERT", "WITH CHECK"],
            ["categories_owner_update", "FOR UPDATE", "USING"],
            ["categories_owner_delete", "FOR DELETE", "USING"],
        ])("creates the %s owner-only policy", async (name, operation, clause) => {
            await runUp();

            const policy = findQuery(`CREATE POLICY ${name}`);

            expect(policy).toBeDefined();
            expect(policy).toContain(operation);
            expect(policy).toContain(
                `${clause} (can_access_categories() AND user_id = current_user_id())`,
            );
        });

        it("checks ownership on update as well", async () => {
            await runUp();

            const policy = findQuery("CREATE POLICY categories_owner_update");

            expect(policy).toContain(
                "WITH CHECK (can_access_categories() AND user_id = current_user_id())",
            );
        });
    });

    describe("down", () => {
        it("drops the owner-only policies", async () => {
            await runDown();

            expect(findQuery("DROP POLICY IF EXISTS categories_owner_select")).toBeDefined();
            expect(findQuery("DROP POLICY IF EXISTS categories_owner_insert")).toBeDefined();
            expect(findQuery("DROP POLICY IF EXISTS categories_owner_update")).toBeDefined();
            expect(findQuery("DROP POLICY IF EXISTS categories_owner_delete")).toBeDefined();
        });

        it("restores the previous type-based policies", async () => {
            await runDown();

            expect(findQuery("CREATE POLICY categories_authenticated_select")).toBeDefined();
            expect(findQuery("CREATE POLICY categories_authenticated_insert")).toBeDefined();
            expect(findQuery("CREATE POLICY categories_authenticated_update")).toBeDefined();
            expect(findQuery("CREATE POLICY categories_authenticated_delete")).toBeDefined();
            expect(findQuery("categories_authenticated_select")).not.toContain("user_id");
        });

        it("removes the index, the foreign key and the column", async () => {
            await runDown();

            expect(queryRunner.dropIndex).toHaveBeenCalledWith(
                "categories",
                "idx_category_user_id",
            );
            expect(queryRunner.dropForeignKey).toHaveBeenCalledWith(
                "categories",
                "fk_category_user",
            );
            expect(queryRunner.dropColumn).toHaveBeenCalledWith("categories", "user_id");
        });

        it("drops the column only after restoring the previous policies", async () => {
            await runDown();

            const restorePolicyIndex = executedSql().findIndex((sql) =>
                sql.includes("CREATE POLICY categories_authenticated_select"),
            );
            const restorePolicyOrder =
                queryRunner.query.mock.invocationCallOrder[restorePolicyIndex];
            const columnDropOrder = queryRunner.dropColumn.mock.invocationCallOrder[0];

            expect(restorePolicyOrder).toBeLessThan(columnDropOrder);
        });

        it("grants the required privileges to abelalves", async () => {
            await runDown();

            expect(
                findQuery("GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE categories TO abelalves"),
            ).toBeDefined();
        });
    });
});
