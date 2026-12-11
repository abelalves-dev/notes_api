import { TaskPriority } from "@utils/enums/taskPriority";
import { QueryRunner, Table, TableForeignKey, TableIndex } from "typeorm";

import { CreateTasksTable1796954587476 } from "../1796954587476-CreateTasksTable";

type MockedQueryRunner = {
    query: jest.Mock;
    createTable: jest.Mock;
    createIndex: jest.Mock;
    dropIndex: jest.Mock;
    dropTable: jest.Mock;
};

describe("CreateTasksTable1796954587476", () => {
    let migration: CreateTasksTable1796954587476;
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

        migration = new CreateTasksTable1796954587476();
    });

    const runUp = () => migration.up(queryRunner as unknown as QueryRunner);
    const runDown = () => migration.down(queryRunner as unknown as QueryRunner);

    describe("up", () => {
        it("creates the tasks table with the expected columns", async () => {
            await runUp();

            expect(queryRunner.createTable).toHaveBeenCalledTimes(1);

            const [table, ifNotExist] = queryRunner.createTable.mock.calls[0] as [Table, boolean];

            expect(table).toBeInstanceOf(Table);
            expect(table.name).toBe("tasks");
            expect(ifNotExist).toBe(true);

            const columns = Object.fromEntries(
                table.columns.map((column) => [column.name, column]),
            );

            expect(Object.keys(columns)).toEqual([
                "id",
                "user_id",
                "is_done",
                "title",
                "description",
                "priority",
                "created_at",
                "updated_at",
                "deleted_at",
            ]);

            expect(columns.id.type).toBe("uuid");
            expect(columns.id.isPrimary).toBe(true);
            expect(columns.id.default).toBe("uuid_generate_v4()");

            expect(columns.user_id.type).toBe("uuid");
            expect(columns.user_id.isNullable).toBe(false);

            expect(columns.is_done.type).toBe("boolean");
            expect(columns.is_done.isNullable).toBe(false);
            expect(columns.is_done.default).toBe(false);

            expect(columns.title.type).toBe("varchar");
            expect(columns.title.length).toBe("255");
            expect(columns.title.isNullable).toBe(false);

            expect(columns.description.type).toBe("varchar");
            expect(columns.description.length).toBe("512");
            expect(columns.description.isNullable).toBe(true);

            expect(columns.created_at.default).toBe("now()");
            expect(columns.updated_at.default).toBe("now()");
            expect(columns.deleted_at.isNullable).toBe(true);
        });

        it("uses the TaskPriority enum with MEDIUM as default", async () => {
            await runUp();

            const table = queryRunner.createTable.mock.calls[0][0] as Table;
            const column = table.columns.find((item) => item.name === "priority");

            expect(column).toBeDefined();
            expect(column?.type).toBe("enum");
            expect(column?.enum).toEqual(Object.values(TaskPriority));
            expect(column?.enum).toEqual(["LOW", "MEDIUM", "HIGH", "URGENT"]);
            expect(column?.default).toBe("'MEDIUM'");
            expect(column?.isNullable).toBe(false);
        });

        it("creates the foreign key to users", async () => {
            await runUp();

            const table = queryRunner.createTable.mock.calls[0][0] as Table;
            const foreignKey = table.foreignKeys?.find((item) => item.name === "fk_task_user");

            expect(foreignKey).toBeInstanceOf(TableForeignKey);
            expect(foreignKey?.columnNames).toEqual(["user_id"]);
            expect(foreignKey?.referencedTableName).toBe("users");
            expect(foreignKey?.referencedColumnNames).toEqual(["id"]);
            expect(foreignKey?.onDelete).toBe("CASCADE");
            expect(foreignKey?.onUpdate).toBe("CASCADE");
        });

        it("creates the user_id index", async () => {
            await runUp();

            expect(queryRunner.createIndex).toHaveBeenCalledTimes(1);

            const [table, index] = createdIndexes()[0];

            expect(table).toBe("tasks");
            expect(index).toBeInstanceOf(TableIndex);
            expect(index.name).toBe("idx_tasks_user_id");
            expect(index.columnNames).toEqual(["user_id"]);
        });

        it("grants the required privileges to abelalves", async () => {
            await runUp();

            const grant = findQuery("GRANT");

            expect(grant).toBeDefined();
            expect(grant).toContain("SELECT, INSERT, UPDATE, DELETE");
            expect(grant).toContain("ON TABLE tasks");
            expect(grant).toContain("TO abelalves");
        });

        it("enables and forces row level security on tasks", async () => {
            await runUp();

            expect(findQuery("ALTER TABLE tasks ENABLE ROW LEVEL SECURITY")).toBeDefined();
            expect(findQuery("ALTER TABLE tasks FORCE ROW LEVEL SECURITY")).toBeDefined();
        });

        it.each([
            ["tasks_owner_select", "FOR SELECT", "USING"],
            ["tasks_owner_insert", "FOR INSERT", "WITH CHECK"],
            ["tasks_owner_update", "FOR UPDATE", "USING"],
            ["tasks_owner_delete", "FOR DELETE", "USING"],
        ])("creates the %s owner-only policy", async (name, operation, clause) => {
            await runUp();

            const policy = findQuery(`CREATE POLICY ${name}`);

            expect(policy).toBeDefined();
            expect(policy).toContain(operation);
            expect(policy).toContain(
                `${clause} (user_id = current_user_id() AND is_user_premium())`,
            );
        });

        it("requires both ownership and PREMIUM on update", async () => {
            await runUp();

            const policy = findQuery("CREATE POLICY tasks_owner_update");

            expect(policy).toContain(
                "WITH CHECK (user_id = current_user_id() AND is_user_premium())",
            );
        });
    });

    describe("down", () => {
        it("drops the owner-only policies and the enum type", async () => {
            await runDown();

            expect(findQuery("DROP POLICY IF EXISTS tasks_owner_select")).toBeDefined();
            expect(findQuery("DROP POLICY IF EXISTS tasks_owner_insert")).toBeDefined();
            expect(findQuery("DROP POLICY IF EXISTS tasks_owner_update")).toBeDefined();
            expect(findQuery("DROP POLICY IF EXISTS tasks_owner_delete")).toBeDefined();
            expect(findQuery("DROP TYPE IF EXISTS tasks_priority_enum")).toBeDefined();
        });

        it("drops the index and the table", async () => {
            await runDown();

            expect(queryRunner.dropIndex).toHaveBeenCalledWith("tasks", "idx_tasks_user_id");
            expect(queryRunner.dropTable).toHaveBeenCalledWith("tasks", true);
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
