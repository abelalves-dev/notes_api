import { UserGender } from "@utils/enums/userGender";
import { UserType } from "@utils/enums/userType";
import { MigrationInterface, QueryRunner, Table, TableIndex } from "typeorm";

export class CreateUsersTable1796938586305 implements MigrationInterface {
    name = "CreateUsersTable1796938586305";

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE EXTENSION IF NOT EXISTS "uuid-ossp"`);

        await queryRunner.createTable(
            new Table({
                name: "users",
                columns: [
                    {
                        name: "id",
                        type: "uuid",
                        isPrimary: true,
                        generationStrategy: "uuid",
                        default: "uuid_generate_v4()",
                    },
                    {
                        name: "full_name",
                        type: "varchar",
                        isNullable: false,
                    },
                    {
                        name: "gender",
                        type: "enum",
                        enum: Object.values(UserGender),
                        isNullable: false,
                    },
                    {
                        name: "date_birth",
                        type: "timestamp",
                        isNullable: false,
                    },
                    {
                        name: "email",
                        type: "varchar",
                        isUnique: true,
                        isNullable: false,
                    },
                    {
                        name: "password",
                        type: "varchar",
                        isNullable: false,
                    },
                    {
                        name: "user_type",
                        type: "enum",
                        enum: Object.values(UserType),
                        isNullable: false,
                    },
                    {
                        name: "created_at",
                        type: "timestamp",
                        default: "now()",
                        isNullable: false,
                    },
                    {
                        name: "updated_at",
                        type: "timestamp",
                        default: "now()",
                        isNullable: false,
                    },
                    {
                        name: "deleted_at",
                        type: "timestamp",
                        isNullable: true,
                    },
                ],
            }),
            true,
        );

        await queryRunner.createIndex(
            "users",
            new TableIndex({
                name: "idx_user_email_unique",
                columnNames: ["email"],
                isUnique: true,
            }),
        );

        await queryRunner.query(`GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE users TO abelalves`);

        await queryRunner.query(`
            CREATE OR REPLACE FUNCTION current_user_id()
            RETURNS uuid
            LANGUAGE sql
            STABLE
            AS $$
                SELECT NULLIF(current_setting('app.current_user_id', true), '')::uuid
            $$
        `);

        await queryRunner.query(`ALTER TABLE users ENABLE ROW LEVEL SECURITY`);
        await queryRunner.query(`ALTER TABLE users FORCE ROW LEVEL SECURITY`);

        await queryRunner.query(`
            CREATE POLICY users_insert_public ON users
                FOR INSERT
                TO abelalves
                WITH CHECK (true)
        `);

        await queryRunner.query(`
            CREATE POLICY users_authenticated_select ON users
                FOR SELECT
                TO abelalves
                USING (current_user_id() IS NOT NULL)
        `);

        await queryRunner.query(`
            CREATE POLICY users_authenticated_update ON users
                FOR UPDATE
                TO abelalves
                USING (current_user_id() IS NOT NULL)
                WITH CHECK (current_user_id() IS NOT NULL)
        `);

        await queryRunner.query(`
            CREATE POLICY users_authenticated_delete ON users
                FOR DELETE
                TO abelalves
                USING (current_user_id() IS NOT NULL)
        `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP POLICY IF EXISTS users_insert_public ON users`);
        await queryRunner.query(`DROP POLICY IF EXISTS users_authenticated_delete ON users`);
        await queryRunner.query(`DROP POLICY IF EXISTS users_authenticated_update ON users`);
        await queryRunner.query(`DROP POLICY IF EXISTS users_authenticated_select ON users`);
        await queryRunner.query(`DROP FUNCTION IF EXISTS current_user_id()`);
        await queryRunner.query(`DROP TYPE IF EXISTS users_gender_enum`);
        await queryRunner.query(`DROP TYPE IF EXISTS users_user_type_enum`);
        await queryRunner.dropIndex("users", "idx_user_email_unique");
        await queryRunner.dropTable("users", true);
    }
}
