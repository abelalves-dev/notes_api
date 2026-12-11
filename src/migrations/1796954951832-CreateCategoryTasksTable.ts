import { MigrationInterface, QueryRunner, Table, TableForeignKey, TableIndex } from "typeorm";

export class CreateCategoryTasksTable1796954951832 implements MigrationInterface {
    name = "CreateCategoryTasksTable1796954951832";

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.createTable(
            new Table({
                name: "category_tasks",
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
                        name: "category_id",
                        type: "uuid",
                        isNullable: false,
                    },
                    {
                        name: "task_id",
                        type: "uuid",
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
                ],
                foreignKeys: [
                    new TableForeignKey({
                        name: "fk_category_task_user",
                        columnNames: ["user_id"],
                        referencedTableName: "users",
                        referencedColumnNames: ["id"],
                        onDelete: "CASCADE",
                        onUpdate: "CASCADE",
                    }),
                    new TableForeignKey({
                        name: "fk_category_task_category",
                        columnNames: ["category_id"],
                        referencedTableName: "categories",
                        referencedColumnNames: ["id"],
                        onDelete: "CASCADE",
                        onUpdate: "CASCADE",
                    }),
                    new TableForeignKey({
                        name: "fk_category_task_task",
                        columnNames: ["task_id"],
                        referencedTableName: "tasks",
                        referencedColumnNames: ["id"],
                        onDelete: "CASCADE",
                        onUpdate: "CASCADE",
                    }),
                ],
            }),
            true,
        );

        await queryRunner.createIndex(
            "category_tasks",
            new TableIndex({
                name: "idx_category_tasks_user_id",
                columnNames: ["user_id"],
            }),
        );

        await queryRunner.createIndex(
            "category_tasks",
            new TableIndex({
                name: "idx_category_tasks_category_id",
                columnNames: ["category_id"],
            }),
        );

        await queryRunner.createIndex(
            "category_tasks",
            new TableIndex({
                name: "idx_category_tasks_task_id",
                columnNames: ["task_id"],
            }),
        );

        await queryRunner.query(
            `GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE category_tasks TO abelalves`,
        );

        await queryRunner.query(`ALTER TABLE category_tasks ENABLE ROW LEVEL SECURITY`);
        await queryRunner.query(`ALTER TABLE category_tasks FORCE ROW LEVEL SECURITY`);

        await queryRunner.query(`
            CREATE POLICY category_tasks_owner_select ON category_tasks
                FOR SELECT
                TO abelalves
                USING (user_id = current_user_id() AND is_user_premium())
        `);

        await queryRunner.query(`
            CREATE POLICY category_tasks_owner_insert ON category_tasks
                FOR INSERT
                TO abelalves
                WITH CHECK (user_id = current_user_id() AND is_user_premium())
        `);

        await queryRunner.query(`
            CREATE POLICY category_tasks_owner_update ON category_tasks
                FOR UPDATE
                TO abelalves
                USING (user_id = current_user_id() AND is_user_premium())
                WITH CHECK (user_id = current_user_id() AND is_user_premium())
        `);

        await queryRunner.query(`
            CREATE POLICY category_tasks_owner_delete ON category_tasks
                FOR DELETE
                TO abelalves
                USING (user_id = current_user_id() AND is_user_premium())
        `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(
            `DROP POLICY IF EXISTS category_tasks_owner_delete ON category_tasks`,
        );
        await queryRunner.query(
            `DROP POLICY IF EXISTS category_tasks_owner_update ON category_tasks`,
        );
        await queryRunner.query(
            `DROP POLICY IF EXISTS category_tasks_owner_insert ON category_tasks`,
        );
        await queryRunner.query(
            `DROP POLICY IF EXISTS category_tasks_owner_select ON category_tasks`,
        );
        await queryRunner.dropIndex("category_tasks", "idx_category_tasks_task_id");
        await queryRunner.dropIndex("category_tasks", "idx_category_tasks_category_id");
        await queryRunner.dropIndex("category_tasks", "idx_category_tasks_user_id");
        await queryRunner.dropTable("category_tasks", true);
    }
}
