import { QueryRunner, Table, TableForeignKey, TableIndex } from "typeorm";

import { CreateRefreshTokensTable1797120000000 } from "../1797120000000-CreateRefreshTokensTable";

type MockedQueryRunner = {
    query: jest.Mock;
    createTable: jest.Mock;
    createIndex: jest.Mock;
    dropIndex: jest.Mock;
    dropTable: jest.Mock;
};

describe("CreateRefreshTokensTable1797120000000", () => {
    let migration: CreateRefreshTokensTable1797120000000;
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

        migration = new CreateRefreshTokensTable1797120000000();
    });

    const runUp = () => migration.up(queryRunner as unknown as QueryRunner);
    const runDown = () => migration.down(queryRunner as unknown as QueryRunner);

    describe("up", () => {
        it("creates the refresh_tokens table with the expected columns", async () => {
            await runUp();

            expect(queryRunner.createTable).toHaveBeenCalledTimes(1);

            const [table, ifNotExist] = queryRunner.createTable.mock.calls[0] as [Table, boolean];

            expect(table).toBeInstanceOf(Table);
            expect(table.name).toBe("refresh_tokens");
            expect(ifNotExist).toBe(true);

            const columns = Object.fromEntries(
                table.columns.map((column) => [column.name, column]),
            );

            expect(Object.keys(columns)).toEqual([
                "id",
                "user_id",
                "token_hash",
                "family_id",
                "expires_at",
                "revoked_at",
                "created_at",
            ]);

            expect(columns.id.type).toBe("uuid");
            expect(columns.id.isPrimary).toBe(true);
            expect(columns.token_hash.type).toBe("varchar");
            expect(columns.token_hash.length).toBe("64");
            expect(columns.token_hash.isNullable).toBe(false);
            expect(columns.family_id.type).toBe("uuid");
            expect(columns.family_id.isNullable).toBe(false);
            expect(columns.expires_at.type).toBe("timestamptz");
            expect(columns.expires_at.isNullable).toBe(false);
            expect(columns.revoked_at.isNullable).toBe(true);
        });

        it("references the users table", async () => {
            await runUp();

            const [table] = queryRunner.createTable.mock.calls[0] as [Table, boolean];

            const foreignKey = table.foreignKeys?.[0] as TableForeignKey;

            expect(foreignKey).toBeInstanceOf(TableForeignKey);
            expect(foreignKey.columnNames).toEqual(["user_id"]);
            expect(foreignKey.referencedTableName).toBe("users");
            expect(foreignKey.onDelete).toBe("CASCADE");
        });

        it("creates the expected indexes", async () => {
            await runUp();

            const indexes = queryRunner.createIndex.mock.calls.map(
                ([, index]) => index as TableIndex,
            );

            expect(indexes.map((index) => index.name)).toEqual([
                "idx_refresh_token_hash_unique",
                "idx_refresh_token_user_id",
                "idx_refresh_token_family_id",
            ]);
            expect(indexes[0].isUnique).toBe(true);
        });

        it("grants privileges to abelalves", async () => {
            await runUp();

            expect(
                findQuery(
                    "GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE refresh_tokens TO abelalves",
                ),
            ).toBeDefined();
        });

        it("enables and forces row level security", async () => {
            await runUp();

            expect(findQuery("ALTER TABLE refresh_tokens ENABLE ROW LEVEL SECURITY")).toBeDefined();
            expect(findQuery("ALTER TABLE refresh_tokens FORCE ROW LEVEL SECURITY")).toBeDefined();
        });

        it("creates fail-closed policies scoped to the current user", async () => {
            await runUp();

            const policyQueries = executedSql().filter((sql) =>
                sql.includes("CREATE POLICY refresh_tokens_owner_"),
            );

            expect(policyQueries).toHaveLength(4);
            policyQueries.forEach((sql) => {
                expect(sql).toContain("user_id = current_user_id()");
            });
        });
    });

    describe("down", () => {
        it("drops the policies, indexes and table", async () => {
            await runDown();

            expect(findQuery("DROP POLICY IF EXISTS refresh_tokens_owner_select")).toBeDefined();
            expect(findQuery("DROP POLICY IF EXISTS refresh_tokens_owner_insert")).toBeDefined();
            expect(findQuery("DROP POLICY IF EXISTS refresh_tokens_owner_update")).toBeDefined();
            expect(findQuery("DROP POLICY IF EXISTS refresh_tokens_owner_delete")).toBeDefined();

            expect(queryRunner.dropIndex).toHaveBeenCalledWith(
                "refresh_tokens",
                "idx_refresh_token_family_id",
            );
            expect(queryRunner.dropIndex).toHaveBeenCalledWith(
                "refresh_tokens",
                "idx_refresh_token_user_id",
            );
            expect(queryRunner.dropIndex).toHaveBeenCalledWith(
                "refresh_tokens",
                "idx_refresh_token_hash_unique",
            );

            expect(queryRunner.dropTable).toHaveBeenCalledWith("refresh_tokens", true);
        });
    });
});
