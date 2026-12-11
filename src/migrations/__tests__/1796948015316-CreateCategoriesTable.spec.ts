import { QueryRunner, Table, TableIndex } from "typeorm";

import { CreateCategoriesTable1796948015316 } from "../1796948015316-CreateCategoriesTable";

type MockedQueryRunner = {
    query: jest.Mock;
    createTable: jest.Mock;
    createIndex: jest.Mock;
    dropIndex: jest.Mock;
    dropTable: jest.Mock;
};

describe("CreateCategoriesTable1796948015316", () => {
    let migration: CreateCategoriesTable1796948015316;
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

        migration = new CreateCategoriesTable1796948015316();
    });

    const runUp = () => migration.up(queryRunner as unknown as QueryRunner);
    const runDown = () => migration.down(queryRunner as unknown as QueryRunner);

    describe("up", () => {
        it("creates the categories table with the expected columns", async () => {
            await runUp();

            expect(queryRunner.createTable).toHaveBeenCalledTimes(1);

            const [table, ifNotExist] = queryRunner.createTable.mock.calls[0] as [Table, boolean];

            expect(table).toBeInstanceOf(Table);
            expect(table.name).toBe("categories");
            expect(ifNotExist).toBe(true);

            const columns = Object.fromEntries(
                table.columns.map((column) => [column.name, column]),
            );

            expect(Object.keys(columns)).toEqual([
                "id",
                "name",
                "description",
                "created_at",
                "updated_at",
                "deleted_at",
            ]);

            expect(columns.id.type).toBe("uuid");
            expect(columns.id.isPrimary).toBe(true);
            expect(columns.id.default).toBe("uuid_generate_v4()");

            expect(columns.name.type).toBe("varchar");
            expect(columns.name.length).toBe("100");
            expect(columns.name.isNullable).toBe(false);

            expect(columns.description.type).toBe("varchar");
            expect(columns.description.length).toBe("255");
            expect(columns.description.isNullable).toBe(true);

            expect(columns.created_at.default).toBe("now()");
            expect(columns.updated_at.default).toBe("now()");
            expect(columns.deleted_at.isNullable).toBe(true);
        });

        it("creates the unique index on name", async () => {
            await runUp();

            expect(queryRunner.createIndex).toHaveBeenCalledTimes(1);

            const [tableName, index] = queryRunner.createIndex.mock.calls[0] as [
                string,
                TableIndex,
            ];

            expect(tableName).toBe("categories");
            expect(index).toBeInstanceOf(TableIndex);
            expect(index.name).toBe("idx_category_name_unique");
            expect(index.columnNames).toEqual(["name"]);
            expect(index.isUnique).toBe(true);
        });

        it("grants the required privileges to abelalves", async () => {
            await runUp();

            const grant = findQuery("GRANT");

            expect(grant).toBeDefined();
            expect(grant).toContain("SELECT, INSERT, UPDATE, DELETE");
            expect(grant).toContain("ON TABLE categories");
            expect(grant).toContain("TO abelalves");
        });

        it("creates the can_access_categories() helper function", async () => {
            await runUp();

            const fn = findQuery("CREATE OR REPLACE FUNCTION can_access_categories()");

            expect(fn).toBeDefined();
            expect(fn).toContain("RETURNS boolean");
        });

        it("restricts access to BASIC and PREMIUM users", async () => {
            await runUp();

            const fn = findQuery("CREATE OR REPLACE FUNCTION can_access_categories()");

            expect(fn).toContain("id = current_user_id()");
            expect(fn).toContain("user_type IN ('BASIC', 'PREMIUM')");
            expect(fn).toContain("deleted_at IS NULL");
        });

        it("enables and forces row level security on categories", async () => {
            await runUp();

            expect(findQuery("ALTER TABLE categories ENABLE ROW LEVEL SECURITY")).toBeDefined();
            expect(findQuery("ALTER TABLE categories FORCE ROW LEVEL SECURITY")).toBeDefined();
        });

        it.each([
            ["categories_authenticated_select", "FOR SELECT", "USING (can_access_categories())"],
            [
                "categories_authenticated_insert",
                "FOR INSERT",
                "WITH CHECK (can_access_categories())",
            ],
            ["categories_authenticated_update", "FOR UPDATE", "USING (can_access_categories())"],
            ["categories_authenticated_delete", "FOR DELETE", "USING (can_access_categories())"],
        ])(
            "creates the %s policy using can_access_categories()",
            async (name, operation, restriction) => {
                await runUp();

                const policy = findQuery(`CREATE POLICY ${name}`);

                expect(policy).toBeDefined();
                expect(policy).toContain(operation);
                expect(policy).toContain(restriction);
            },
        );

        it("requires the same restriction when inserting and updating rows", async () => {
            await runUp();

            expect(findQuery("CREATE POLICY categories_authenticated_insert")).toContain(
                "WITH CHECK (can_access_categories())",
            );
            expect(findQuery("CREATE POLICY categories_authenticated_update")).toContain(
                "WITH CHECK (can_access_categories())",
            );
        });
    });

    describe("down", () => {
        it("drops every policy, the helper function, the index and the table", async () => {
            await runDown();

            expect(
                findQuery("DROP POLICY IF EXISTS categories_authenticated_insert ON categories"),
            ).toBeDefined();
            expect(
                findQuery("DROP POLICY IF EXISTS categories_authenticated_delete ON categories"),
            ).toBeDefined();
            expect(
                findQuery("DROP POLICY IF EXISTS categories_authenticated_update ON categories"),
            ).toBeDefined();
            expect(
                findQuery("DROP POLICY IF EXISTS categories_authenticated_select ON categories"),
            ).toBeDefined();
            expect(findQuery("DROP FUNCTION IF EXISTS can_access_categories()")).toBeDefined();

            expect(queryRunner.dropIndex).toHaveBeenCalledWith(
                "categories",
                "idx_category_name_unique",
            );
            expect(queryRunner.dropTable).toHaveBeenCalledWith("categories", true);
        });

        it("drops policies and the function before the table", async () => {
            await runDown();

            const lastPolicyDropIndex = executedSql().reduce(
                (last, sql, index) => (sql.includes("DROP POLICY") ? index : last),
                -1,
            );
            const functionDropIndex = executedSql().findIndex((sql) =>
                sql.includes("DROP FUNCTION IF EXISTS can_access_categories()"),
            );

            const policyDropOrder = queryRunner.query.mock.invocationCallOrder[lastPolicyDropIndex];
            const functionDropOrder = queryRunner.query.mock.invocationCallOrder[functionDropIndex];
            const tableDropOrder = queryRunner.dropTable.mock.invocationCallOrder[0];

            expect(policyDropOrder).toBeLessThan(functionDropOrder);
            expect(functionDropOrder).toBeLessThan(tableDropOrder);
        });
    });
});
