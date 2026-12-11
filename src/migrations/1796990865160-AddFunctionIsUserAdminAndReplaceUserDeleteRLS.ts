import { MigrationInterface, QueryRunner } from "typeorm";

export class AddFunctionIsUserAdminAndReplaceUserDeleteRLS1796990865160 implements MigrationInterface {
    name = "AddFunctionIsUserAdminAndReplaceUserDeleteRLS1796990865160";

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            CREATE OR REPLACE FUNCTION is_user_admin()
            RETURNS boolean
            LANGUAGE sql
            STABLE
            AS $$
                SELECT EXISTS (
                    SELECT 1
                    FROM users
                    WHERE id = current_user_id()
                      AND user_type = 'ADMIN'
                      AND deleted_at IS NULL
                )
            $$
        `);

        await queryRunner.query(`DROP POLICY IF EXISTS users_authenticated_delete ON users`);

        await queryRunner.query(`
            CREATE POLICY users_authenticated_delete ON users
                FOR DELETE
                TO abelalves
                USING (is_user_admin())
        `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP POLICY IF EXISTS users_authenticated_delete ON users`);

        await queryRunner.query(`
            CREATE POLICY users_authenticated_delete ON users
                FOR DELETE
                TO abelalves
                USING (current_user_id() IS NOT NULL)
        `);

        await queryRunner.query(`DROP FUNCTION IF EXISTS is_user_admin()`);
    }
}
