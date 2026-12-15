import { MigrationInterface, QueryRunner, Table, TableForeignKey, TableIndex } from "typeorm";

export class CreateRefreshTokensTable1797120000000 implements MigrationInterface {
    name = "CreateRefreshTokensTable1797120000000";

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.createTable(
            new Table({
                name: "refresh_tokens",
                columns: [
                    {
                        name: "id",
                        type: "uuid",
                        isPrimary: true,
                        generationStrategy: "uuid",
                        default: "uuid_generate_v4()",
                    },
                    {
                        name: "user_id",
                        type: "uuid",
                        isNullable: false,
                    },
                    {
                        name: "token_hash",
                        type: "varchar",
                        length: "64",
                        isNullable: false,
                    },
                    {
                        name: "family_id",
                        type: "uuid",
                        isNullable: false,
                    },
                    {
                        name: "expires_at",
                        type: "timestamptz",
                        isNullable: false,
                    },
                    {
                        name: "revoked_at",
                        type: "timestamptz",
                        isNullable: true,
                    },
                    {
                        name: "created_at",
                        type: "timestamptz",
                        default: "now()",
                        isNullable: false,
                    },
                ],
                foreignKeys: [
                    new TableForeignKey({
                        name: "fk_refresh_token_user",
                        columnNames: ["user_id"],
                        referencedTableName: "users",
                        referencedColumnNames: ["id"],
                        onDelete: "CASCADE",
                        onUpdate: "CASCADE",
                    }),
                ],
            }),
            true,
        );

        await queryRunner.createIndex(
            "refresh_tokens",
            new TableIndex({
                name: "idx_refresh_token_hash_unique",
                columnNames: ["token_hash"],
                isUnique: true,
            }),
        );

        await queryRunner.createIndex(
            "refresh_tokens",
            new TableIndex({
                name: "idx_refresh_token_user_id",
                columnNames: ["user_id"],
            }),
        );

        await queryRunner.createIndex(
            "refresh_tokens",
            new TableIndex({
                name: "idx_refresh_token_family_id",
                columnNames: ["family_id"],
            }),
        );

        await queryRunner.query(
            `GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE refresh_tokens TO abelalves`,
        );

        await queryRunner.query(`ALTER TABLE refresh_tokens ENABLE ROW LEVEL SECURITY`);
        await queryRunner.query(`ALTER TABLE refresh_tokens FORCE ROW LEVEL SECURITY`);

        await queryRunner.query(`
            CREATE POLICY refresh_tokens_owner_select ON refresh_tokens
                FOR SELECT
                TO abelalves
                USING (user_id = current_user_id())
        `);

        await queryRunner.query(`
            CREATE POLICY refresh_tokens_owner_insert ON refresh_tokens
                FOR INSERT
                TO abelalves
                WITH CHECK (user_id = current_user_id())
        `);

        await queryRunner.query(`
            CREATE POLICY refresh_tokens_owner_update ON refresh_tokens
                FOR UPDATE
                TO abelalves
                USING (user_id = current_user_id())
                WITH CHECK (user_id = current_user_id())
        `);

        await queryRunner.query(`
            CREATE POLICY refresh_tokens_owner_delete ON refresh_tokens
                FOR DELETE
                TO abelalves
                USING (user_id = current_user_id())
        `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(
            `DROP POLICY IF EXISTS refresh_tokens_owner_delete ON refresh_tokens`,
        );
        await queryRunner.query(
            `DROP POLICY IF EXISTS refresh_tokens_owner_update ON refresh_tokens`,
        );
        await queryRunner.query(
            `DROP POLICY IF EXISTS refresh_tokens_owner_insert ON refresh_tokens`,
        );
        await queryRunner.query(
            `DROP POLICY IF EXISTS refresh_tokens_owner_select ON refresh_tokens`,
        );

        await queryRunner.dropIndex("refresh_tokens", "idx_refresh_token_family_id");
        await queryRunner.dropIndex("refresh_tokens", "idx_refresh_token_user_id");
        await queryRunner.dropIndex("refresh_tokens", "idx_refresh_token_hash_unique");

        await queryRunner.dropTable("refresh_tokens", true);
    }
}
