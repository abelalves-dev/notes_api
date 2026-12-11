import { UserGender } from "@utils/enums/userGender";
import { UserType } from "@utils/enums/userType";
import { QueryRunner, Table, TableIndex } from "typeorm";

import { CreateUsersTable1796938586305 } from "../1796938586305-CreateUsersTable";

type MockedQueryRunner = {
    query: jest.Mock;
    createTable: jest.Mock;
    createIndex: jest.Mock;
    dropIndex: jest.Mock;
    dropTable: jest.Mock;
};

describe("CreateUsersTable1796938586305", () => {
    let migration: CreateUsersTable1796938586305;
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

        migration = new CreateUsersTable1796938586305();
    });

    const runUp = () => migration.up(queryRunner as unknown as QueryRunner);
    const runDown = () => migration.down(queryRunner as unknown as QueryRunner);

    describe("up", () => {
        it("creates the uuid-ossp extension", async () => {
            await runUp();

            expect(findQuery('CREATE EXTENSION IF NOT EXISTS "uuid-ossp"')).toBeDefined();
        });

        it("creates the users table with the expected columns", async () => {
            await runUp();

            expect(queryRunner.createTable).toHaveBeenCalledTimes(1);

            const [table, ifNotExist] = queryRunner.createTable.mock.calls[0] as [Table, boolean];

            expect(table).toBeInstanceOf(Table);
            expect(table.name).toBe("users");
            expect(ifNotExist).toBe(true);

            const columns = Object.fromEntries(
                table.columns.map((column) => [column.name, column]),
            );

            expect(Object.keys(columns)).toEqual([
                "id",
                "full_name",
                "gender",
                "date_birth",
                "email",
                "password",
                "user_type",
                "created_at",
                "updated_at",
                "deleted_at",
            ]);

            expect(columns.id.type).toBe("uuid");
            expect(columns.id.isPrimary).toBe(true);
            expect(columns.id.default).toBe("uuid_generate_v4()");

            expect(columns.gender.type).toBe("enum");
            expect(columns.gender.enum).toEqual(Object.values(UserGender));
            expect(columns.user_type.type).toBe("enum");
            expect(columns.user_type.enum).toEqual(Object.values(UserType));

            expect(columns.email.isUnique).toBe(true);
            expect(columns.password.isNullable).toBe(false);
            expect(columns.deleted_at.isNullable).toBe(true);
        });

        it("creates the unique index on email", async () => {
            await runUp();

            expect(queryRunner.createIndex).toHaveBeenCalledTimes(1);

            const [tableName, index] = queryRunner.createIndex.mock.calls[0] as [
                string,
                TableIndex,
            ];

            expect(tableName).toBe("users");
            expect(index).toBeInstanceOf(TableIndex);
            expect(index.name).toBe("idx_user_email_unique");
            expect(index.columnNames).toEqual(["email"]);
            expect(index.isUnique).toBe(true);
        });

        it("grants the required privileges to abelalves", async () => {
            await runUp();

            const grant = findQuery("GRANT");

            expect(grant).toBeDefined();
            expect(grant).toContain("SELECT, INSERT, UPDATE, DELETE");
            expect(grant).toContain("ON TABLE users");
            expect(grant).toContain("TO abelalves");
        });

        it("creates the current_user_id() helper function", async () => {
            await runUp();

            const fn = findQuery("CREATE OR REPLACE FUNCTION current_user_id()");

            expect(fn).toBeDefined();
            expect(fn).toContain("RETURNS uuid");
            expect(fn).toContain("current_setting('app.current_user_id', true)");
            expect(fn).toContain("NULLIF");
        });

        it("enables and forces row level security on users", async () => {
            await runUp();

            expect(findQuery("ALTER TABLE users ENABLE ROW LEVEL SECURITY")).toBeDefined();
            expect(findQuery("ALTER TABLE users FORCE ROW LEVEL SECURITY")).toBeDefined();
        });

        it("creates a public insert policy", async () => {
            await runUp();

            const policy = findQuery("CREATE POLICY users_insert_public");

            expect(policy).toBeDefined();
            expect(policy).toContain("FOR INSERT");
            expect(policy).toContain("WITH CHECK (true)");
        });

        it.each([
            ["users_authenticated_select", "FOR SELECT"],
            ["users_authenticated_update", "FOR UPDATE"],
            ["users_authenticated_delete", "FOR DELETE"],
        ])("creates the %s policy restricted to authenticated users", async (name, operation) => {
            await runUp();

            const policy = findQuery(`CREATE POLICY ${name}`);

            expect(policy).toBeDefined();
            expect(policy).toContain(operation);
            expect(policy).toContain("USING (current_user_id() IS NOT NULL)");
        });

        it("requires authentication on update as well", async () => {
            await runUp();

            const policy = findQuery("CREATE POLICY users_authenticated_update");

            expect(policy).toContain("WITH CHECK (current_user_id() IS NOT NULL)");
        });
    });

    describe("down", () => {
        it("drops every policy, the helper function, the enum types, the index and the table", async () => {
            await runDown();

            expect(findQuery("DROP POLICY IF EXISTS users_insert_public ON users")).toBeDefined();
            expect(
                findQuery("DROP POLICY IF EXISTS users_authenticated_delete ON users"),
            ).toBeDefined();
            expect(
                findQuery("DROP POLICY IF EXISTS users_authenticated_update ON users"),
            ).toBeDefined();
            expect(
                findQuery("DROP POLICY IF EXISTS users_authenticated_select ON users"),
            ).toBeDefined();
            expect(findQuery("DROP FUNCTION IF EXISTS current_user_id()")).toBeDefined();
            expect(findQuery("DROP TYPE IF EXISTS users_gender_enum")).toBeDefined();
            expect(findQuery("DROP TYPE IF EXISTS users_user_type_enum")).toBeDefined();

            expect(queryRunner.dropIndex).toHaveBeenCalledWith("users", "idx_user_email_unique");
            expect(queryRunner.dropTable).toHaveBeenCalledWith("users", true);
        });

        it("drops policies before the table", async () => {
            await runDown();

            const lastPolicyDrop = Math.max(
                ...queryRunner.query.mock.calls
                    .filter(([sql]) => String(sql).includes("DROP POLICY"))
                    .map((_, index) => index),
            );
            const policyDropOrder = queryRunner.query.mock.invocationCallOrder[lastPolicyDrop];
            const tableDropOrder = queryRunner.dropTable.mock.invocationCallOrder[0];

            expect(policyDropOrder).toBeLessThan(tableDropOrder);
        });
    });
});
