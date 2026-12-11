import { MigrationInterface, QueryRunner, Table, TableIndex } from "typeorm";

export class CreateCategoriesTable1796948015316 implements MigrationInterface {
    name = "CreateCategoriesTable1796948015316";

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.createTable(
            new Table({
                name: "categories",
                columns: [
                    {
                        name: "id",
                        type: "uuid",
                        isPrimary: true,
                        generationStrategy: "uuid",
                        default: "uuid_generate_v4()",
                    },
                    {
                        name: "name",
                        type: "varchar",
                        length: "100",
                        isNullable: false,
                    },
                    {
                        name: "description",
                        type: "varchar",
                        length: "255",
                        isNullable: true,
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
            "categories",
            new TableIndex({
                name: "idx_category_name_unique",
                columnNames: ["name"],
                isUnique: true,
            }),
        );

        await queryRunner.query(
            `GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE categories TO abelalves`,
        );

        await queryRunner.query(`
            CREATE OR REPLACE FUNCTION can_access_categories()
            RETURNS boolean
            LANGUAGE sql
            STABLE
            AS $$
                SELECT EXISTS (
                    SELECT 1
                    FROM users
                    WHERE id = current_user_id()
                      AND user_type IN ('BASIC', 'PREMIUM')
                      AND deleted_at IS NULL
                )
            $$
        `);

        await queryRunner.query(`ALTER TABLE categories ENABLE ROW LEVEL SECURITY`);
        await queryRunner.query(`ALTER TABLE categories FORCE ROW LEVEL SECURITY`);

        await queryRunner.query(`
            CREATE POLICY categories_authenticated_select ON categories
                FOR SELECT
                TO abelalves
                USING (can_access_categories())
        `);

        await queryRunner.query(`
            CREATE POLICY categories_authenticated_insert ON categories
                FOR INSERT
                TO abelalves
                WITH CHECK (can_access_categories())
        `);

        await queryRunner.query(`
            CREATE POLICY categories_authenticated_update ON categories
                FOR UPDATE
                TO abelalves
                USING (can_access_categories())
                WITH CHECK (can_access_categories())
        `);

        await queryRunner.query(`
            CREATE POLICY categories_authenticated_delete ON categories
                FOR DELETE
                TO abelalves
                USING (can_access_categories())
        `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(
            `DROP POLICY IF EXISTS categories_authenticated_delete ON categories`,
        );
        await queryRunner.query(
            `DROP POLICY IF EXISTS categories_authenticated_update ON categories`,
        );
        await queryRunner.query(
            `DROP POLICY IF EXISTS categories_authenticated_insert ON categories`,
        );
        await queryRunner.query(
            `DROP POLICY IF EXISTS categories_authenticated_select ON categories`,
        );
        await queryRunner.query(`DROP FUNCTION IF EXISTS can_access_categories()`);
        await queryRunner.dropIndex("categories", "idx_category_name_unique");
        await queryRunner.dropTable("categories", true);
    }
}
