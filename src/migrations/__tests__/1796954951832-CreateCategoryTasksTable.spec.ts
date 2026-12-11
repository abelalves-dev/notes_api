import { QueryRunner, Table, TableForeignKey, TableIndex } from "typeorm";

import { CreateCategoryTasksTable1796954951832 } from "../1796954951832-CreateCategoryTasksTable";

type MockedQueryRunner = {
    query: jest.Mock;
    createTable: jest.Mock;
    createIndex: jest.Mock;
    dropIndex: jest.Mock;
    dropTable: jest.Mock;
};

describe("CreateCategoryTasksTable1796954951832", () => {
    let migration: CreateCategoryTasksTable1796954951832;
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

        migration = new CreateCategoryTasksTable1796954951832();
    });

    const runUp = () => migration.up(queryRunner as unknown as QueryRunner);
    const runDown = () => migration.down(queryRunner as unknown as QueryRunner);

    describe("up", () => {
        it("creates the category_tasks table with the expected columns", async () => {
            await runUp();

            expect(queryRunner.createTable).toHaveBeenCalledTimes(1);

            const [table, ifNotExist] = queryRunner.createTable.mock.calls[0] as [Table, boolean];

            expect(table).toBeInstanceOf(Table);
            expect(table.name).toBe("category_tasks");
            expect(ifNotExist).toBe(true);

            const columns = Object.fromEntries(
                table.columns.map((column) => [column.name, column]),
            );

            expect(Object.keys(columns)).toEqual([
                "id",
                "user_id",
                "category_id",
                "task_id",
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
            expect(columns.task_id.type).toBe("uuid");
            expect(columns.task_id.isNullable).toBe(false);

            expect(columns.created_at.default).toBe("now()");
            expect(columns.updated_at.default).toBe("now()");
        });

        it.each([
            ["fk_category_task_user", "users", "user_id"],
            ["fk_category_task_category", "categories", "category_id"],
            ["fk_category_task_task", "tasks", "task_id"],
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
            ["idx_category_tasks_user_id", "user_id"],
            ["idx_category_tasks_category_id", "category_id"],
            ["idx_category_tasks_task_id", "task_id"],
        ])("creates the %s index", async (name, column) => {
            await runUp();

            const index = createdIndexes().find(([, item]) => item.name === name);

            expect(index).toBeDefined();
            expect(index?.[0]).toBe("category_tasks");
            expect(index?.[1]).toBeInstanceOf(TableIndex);
            expect(index?.[1].columnNames).toEqual([column]);
        });

        it("grants the required privileges to abelalves", async () => {
            await runUp();

            const grant = findQuery("GRANT");

            expect(grant).toBeDefined();
            expect(grant).toContain("SELECT, INSERT, UPDATE, DELETE");
            expect(grant).toContain("ON TABLE category_tasks");
            expect(grant).toContain("TO abelalves");
        });

        it("enables and forces row level security on category_tasks", async () => {
            await runUp();

            expect(findQuery("ALTER TABLE category_tasks ENABLE ROW LEVEL SECURITY")).toBeDefined();
            expect(findQuery("ALTER TABLE category_tasks FORCE ROW LEVEL SECURITY")).toBeDefined();
        });

        it.each([
            ["category_tasks_owner_select", "FOR SELECT", "USING"],
            ["category_tasks_owner_insert", "FOR INSERT", "WITH CHECK"],
            ["category_tasks_owner_update", "FOR UPDATE", "USING"],
            ["category_tasks_owner_delete", "FOR DELETE", "USING"],
        ])(
            "creates the %s policy requiring ownership and PREMIUM",
            async (name, operation, clause) => {
                await runUp();

                const policy = findQuery(`CREATE POLICY ${name}`);

                expect(policy).toBeDefined();
                expect(policy).toContain(operation);
                expect(policy).toContain(
                    `${clause} (user_id = current_user_id() AND is_user_premium())`,
                );
            },
        );

        it("uses is_user_premium() on every policy", async () => {
            await runUp();

            const policies = executedSql().filter((sql) => sql.includes("CREATE POLICY"));

            expect(policies).toHaveLength(4);
            policies.forEach((policy) => expect(policy).toContain("is_user_premium()"));
        });

        it("requires both ownership and PREMIUM on update", async () => {
            await runUp();

            const policy = findQuery("CREATE POLICY category_tasks_owner_update");

            expect(policy).toContain(
                "WITH CHECK (user_id = current_user_id() AND is_user_premium())",
            );
        });
    });

    describe("down", () => {
        it("drops the owner-only policies", async () => {
            await runDown();

            expect(findQuery("DROP POLICY IF EXISTS category_tasks_owner_select")).toBeDefined();
            expect(findQuery("DROP POLICY IF EXISTS category_tasks_owner_insert")).toBeDefined();
            expect(findQuery("DROP POLICY IF EXISTS category_tasks_owner_update")).toBeDefined();
            expect(findQuery("DROP POLICY IF EXISTS category_tasks_owner_delete")).toBeDefined();
        });

        it("drops the indexes and the table", async () => {
            await runDown();

            expect(queryRunner.dropIndex).toHaveBeenCalledWith(
                "category_tasks",
                "idx_category_tasks_task_id",
            );
            expect(queryRunner.dropIndex).toHaveBeenCalledWith(
                "category_tasks",
                "idx_category_tasks_category_id",
            );
            expect(queryRunner.dropIndex).toHaveBeenCalledWith(
                "category_tasks",
                "idx_category_tasks_user_id",
            );
            expect(queryRunner.dropTable).toHaveBeenCalledWith("category_tasks", true);
        });

        it("drops the policies before the table", async () => {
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
