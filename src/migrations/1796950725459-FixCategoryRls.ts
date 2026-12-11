import { MigrationInterface, QueryRunner, TableColumn, TableForeignKey, TableIndex } from "typeorm";

export class FixCategoryRls1796950725459 implements MigrationInterface {
    name = "FixCategoryRls1796950725459";

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.addColumn(
            "categories",
            new TableColumn({
                name: "user_id",
                type: "uuid",
                isNullable: false,
            }),
        );

        await queryRunner.createForeignKey(
            "categories",
            new TableForeignKey({
                name: "fk_category_user",
                columnNames: ["user_id"],
                referencedTableName: "users",
                referencedColumnNames: ["id"],
                onDelete: "CASCADE",
                onUpdate: "CASCADE",
            }),
        );

        await queryRunner.createIndex(
            "categories",
            new TableIndex({
                name: "idx_category_user_id",
                columnNames: ["user_id"],
            }),
        );

        await queryRunner.query(
            `GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE categories TO abelalves`,
        );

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

        await queryRunner.query(`
            CREATE POLICY categories_owner_select ON categories
                FOR SELECT
                TO abelalves
                USING (can_access_categories() AND user_id = current_user_id())
        `);

        await queryRunner.query(`
            CREATE POLICY categories_owner_insert ON categories
                FOR INSERT
                TO abelalves
                WITH CHECK (can_access_categories() AND user_id = current_user_id())
        `);

        await queryRunner.query(`
            CREATE POLICY categories_owner_update ON categories
                FOR UPDATE
                TO abelalves
                USING (can_access_categories() AND user_id = current_user_id())
                WITH CHECK (can_access_categories() AND user_id = current_user_id())
        `);

        await queryRunner.query(`
            CREATE POLICY categories_owner_delete ON categories
                FOR DELETE
                TO abelalves
                USING (can_access_categories() AND user_id = current_user_id())
        `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP POLICY IF EXISTS categories_owner_delete ON categories`);
        await queryRunner.query(`DROP POLICY IF EXISTS categories_owner_update ON categories`);
        await queryRunner.query(`DROP POLICY IF EXISTS categories_owner_insert ON categories`);
        await queryRunner.query(`DROP POLICY IF EXISTS categories_owner_select ON categories`);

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

        await queryRunner.dropIndex("categories", "idx_category_user_id");
        await queryRunner.dropForeignKey("categories", "fk_category_user");
        await queryRunner.dropColumn("categories", "user_id");

        await queryRunner.query(
            `GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE categories TO abelalves`,
        );
    }
}
