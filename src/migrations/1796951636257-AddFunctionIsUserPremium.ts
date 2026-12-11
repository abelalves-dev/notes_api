import { MigrationInterface, QueryRunner } from "typeorm";

export class AddFunctionIsUserPremium1796951636257 implements MigrationInterface {
    name = "AddFunctionIsUserPremium1796951636257";

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            CREATE OR REPLACE FUNCTION is_user_premium()
            RETURNS boolean
            LANGUAGE sql
            STABLE
            AS $$
                SELECT EXISTS (
                    SELECT 1
                    FROM users
                    WHERE id = current_user_id()
                      AND user_type = 'PREMIUM'
                      AND deleted_at IS NULL
                )
            $$
        `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP FUNCTION IF EXISTS is_user_premium()`);
    }
}
