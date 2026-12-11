import { QueryRunner, Table, TableCheck, TableForeignKey, TableIndex } from "typeorm";

import { CreateTaskLinksTable1796955880874 } from "../1796955880874-CreateTaskLinksTable";

type MockedQueryRunner = {
    query: jest.Mock;
    createTable: jest.Mock;
    createIndex: jest.Mock;
    dropIndex: jest.Mock;
    dropTable: jest.Mock;
};

describe("CreateTaskLinksTable1796955880874", () => {
    let migration: CreateTaskLinksTable1796955880874;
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

        migration = new CreateTaskLinksTable1796955880874();
    });

    const runUp = () => migration.up(queryRunner as unknown as QueryRunner);
    const runDown = () => migration.down(queryRunner as unknown as QueryRunner);

    describe("up", () => {
        it("creates the task_links table with the expected columns", async () => {
            await runUp();

            expect(queryRunner.createTable).toHaveBeenCalledTimes(1);

            const [table, ifNotExist] = queryRunner.createTable.mock.calls[0] as [Table, boolean];

            expect(table).toBeInstanceOf(Table);
            expect(table.name).toBe("task_links");
            expect(ifNotExist).toBe(true);

            const columns = Object.fromEntries(
                table.columns.map((column) => [column.name, column]),
            );

            expect(Object.keys(columns)).toEqual([
                "id",
                "user_id",
                "task_one_id",
                "task_two_id",
                "created_at",
                "updated_at",
            ]);

            expect(columns.id.type).toBe("uuid");
            expect(columns.id.isPrimary).toBe(true);
            expect(columns.id.default).toBe("uuid_generate_v4()");

            expect(columns.user_id.type).toBe("uuid");
            expect(columns.user_id.isNullable).toBe(false);
            expect(columns.task_one_id.type).toBe("uuid");
            expect(columns.task_one_id.isNullable).toBe(false);
            expect(columns.task_two_id.type).toBe("uuid");
            expect(columns.task_two_id.isNullable).toBe(false);

            expect(columns.created_at.default).toBe("now()");
            expect(columns.updated_at.default).toBe("now()");
        });

        it.each([
            ["fk_task_link_user", "users", "user_id"],
            ["fk_task_link_task_one", "tasks", "task_one_id"],
            ["fk_task_link_task_two", "tasks", "task_two_id"],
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

        it("prevents a task from being linked to itself", async () => {
            await runUp();

            const table = queryRunner.createTable.mock.calls[0][0] as Table;
            const check = table.checks?.find(
                (item) => item.name === "chk_task_link_distinct_tasks",
            );

            expect(check).toBeInstanceOf(TableCheck);
            expect(check?.expression).toBe(`"task_one_id" <> "task_two_id"`);
        });

        it.each([
            ["idx_task_link_user_id", ["user_id"]],
            ["idx_task_link_task_one_id", ["task_one_id"]],
            ["idx_task_link_task_two_id", ["task_two_id"]],
        ])("creates the %s index", async (name, columns) => {
            await runUp();

            const index = createdIndexes().find(([, item]) => item.name === name);

            expect(index).toBeDefined();
            expect(index?.[0]).toBe("task_links");
            expect(index?.[1]).toBeInstanceOf(TableIndex);
            expect(index?.[1].columnNames).toEqual(columns);
        });

        it("creates a symmetric unique index to avoid duplicated links", async () => {
            await runUp();

            const indexSql = findQuery("CREATE UNIQUE INDEX idx_task_link_user_tasks_unique");

            expect(indexSql).toBeDefined();
            expect(indexSql).toContain("ON task_links");
            expect(indexSql).toContain(
                "(user_id, LEAST(task_one_id, task_two_id), GREATEST(task_one_id, task_two_id))",
            );
        });

        it("grants the required privileges to abelalves", async () => {
            await runUp();

            const grant = findQuery("GRANT");

            expect(grant).toBeDefined();
            expect(grant).toContain("SELECT, INSERT, UPDATE, DELETE");
            expect(grant).toContain("ON TABLE task_links");
            expect(grant).toContain("TO abelalves");
        });

        it("enables and forces row level security on task_links", async () => {
            await runUp();

            expect(findQuery("ALTER TABLE task_links ENABLE ROW LEVEL SECURITY")).toBeDefined();
            expect(findQuery("ALTER TABLE task_links FORCE ROW LEVEL SECURITY")).toBeDefined();
        });

        it.each([
            ["task_links_owner_select", "FOR SELECT", "USING"],
            ["task_links_owner_insert", "FOR INSERT", "WITH CHECK"],
            ["task_links_owner_update", "FOR UPDATE", "USING"],
            ["task_links_owner_delete", "FOR DELETE", "USING"],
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

            const policy = findQuery("CREATE POLICY task_links_owner_update");

            expect(policy).toContain(
                "WITH CHECK (user_id = current_user_id() AND is_user_premium())",
            );
        });
    });

    describe("down", () => {
        it("drops the owner-only policies", async () => {
            await runDown();

            expect(findQuery("DROP POLICY IF EXISTS task_links_owner_select")).toBeDefined();
            expect(findQuery("DROP POLICY IF EXISTS task_links_owner_insert")).toBeDefined();
            expect(findQuery("DROP POLICY IF EXISTS task_links_owner_update")).toBeDefined();
            expect(findQuery("DROP POLICY IF EXISTS task_links_owner_delete")).toBeDefined();
        });

        it("drops the indexes and the table", async () => {
            await runDown();

            expect(findQuery("DROP INDEX IF EXISTS idx_task_link_user_tasks_unique")).toBeDefined();
            expect(queryRunner.dropIndex).toHaveBeenCalledWith(
                "task_links",
                "idx_task_link_task_two_id",
            );
            expect(queryRunner.dropIndex).toHaveBeenCalledWith(
                "task_links",
                "idx_task_link_task_one_id",
            );
            expect(queryRunner.dropIndex).toHaveBeenCalledWith(
                "task_links",
                "idx_task_link_user_id",
            );
            expect(queryRunner.dropTable).toHaveBeenCalledWith("task_links", true);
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
