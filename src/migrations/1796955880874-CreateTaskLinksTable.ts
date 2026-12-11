import { MigrationInterface, QueryRunner, Table, TableForeignKey, TableIndex } from "typeorm";

export class CreateTaskLinksTable1796955880874 implements MigrationInterface {
    name = "CreateTaskLinksTable1796955880874";

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.createTable(
            new Table({
                name: "task_links",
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
                        name: "task_one_id",
                        type: "uuid",
                        isNullable: false,
                    },
                    {
                        name: "task_two_id",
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
                        name: "fk_task_link_user",
                        columnNames: ["user_id"],
                        referencedTableName: "users",
                        referencedColumnNames: ["id"],
                        onDelete: "CASCADE",
                        onUpdate: "CASCADE",
                    }),
                    new TableForeignKey({
                        name: "fk_task_link_task_one",
                        columnNames: ["task_one_id"],
                        referencedTableName: "tasks",
                        referencedColumnNames: ["id"],
                        onDelete: "CASCADE",
                        onUpdate: "CASCADE",
                    }),
                    new TableForeignKey({
                        name: "fk_task_link_task_two",
                        columnNames: ["task_two_id"],
                        referencedTableName: "tasks",
                        referencedColumnNames: ["id"],
                        onDelete: "CASCADE",
                        onUpdate: "CASCADE",
                    }),
                ],
                checks: [
                    {
                        name: "chk_task_link_distinct_tasks",
                        expression: `"task_one_id" <> "task_two_id"`,
                    },
                ],
            }),
            true,
        );

        await queryRunner.createIndex(
            "task_links",
            new TableIndex({
                name: "idx_task_link_user_id",
                columnNames: ["user_id"],
            }),
        );

        await queryRunner.createIndex(
            "task_links",
            new TableIndex({
                name: "idx_task_link_task_one_id",
                columnNames: ["task_one_id"],
            }),
        );

        await queryRunner.createIndex(
            "task_links",
            new TableIndex({
                name: "idx_task_link_task_two_id",
                columnNames: ["task_two_id"],
            }),
        );

        await queryRunner.query(`
            CREATE UNIQUE INDEX idx_task_link_user_tasks_unique
                ON task_links (user_id, LEAST(task_one_id, task_two_id), GREATEST(task_one_id, task_two_id))
        `);

        await queryRunner.query(
            `GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE task_links TO abelalves`,
        );

        await queryRunner.query(`ALTER TABLE task_links ENABLE ROW LEVEL SECURITY`);
        await queryRunner.query(`ALTER TABLE task_links FORCE ROW LEVEL SECURITY`);

        await queryRunner.query(`
            CREATE POLICY task_links_owner_select ON task_links
                FOR SELECT
                TO abelalves
                USING (user_id = current_user_id() AND is_user_premium())
        `);

        await queryRunner.query(`
            CREATE POLICY task_links_owner_insert ON task_links
                FOR INSERT
                TO abelalves
                WITH CHECK (user_id = current_user_id() AND is_user_premium())
        `);

        await queryRunner.query(`
            CREATE POLICY task_links_owner_update ON task_links
                FOR UPDATE
                TO abelalves
                USING (user_id = current_user_id() AND is_user_premium())
                WITH CHECK (user_id = current_user_id() AND is_user_premium())
        `);

        await queryRunner.query(`
            CREATE POLICY task_links_owner_delete ON task_links
                FOR DELETE
                TO abelalves
                USING (user_id = current_user_id() AND is_user_premium())
        `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP POLICY IF EXISTS task_links_owner_delete ON task_links`);
        await queryRunner.query(`DROP POLICY IF EXISTS task_links_owner_update ON task_links`);
        await queryRunner.query(`DROP POLICY IF EXISTS task_links_owner_insert ON task_links`);
        await queryRunner.query(`DROP POLICY IF EXISTS task_links_owner_select ON task_links`);
        await queryRunner.query(`DROP INDEX IF EXISTS idx_task_link_user_tasks_unique`);
        await queryRunner.dropIndex("task_links", "idx_task_link_task_two_id");
        await queryRunner.dropIndex("task_links", "idx_task_link_task_one_id");
        await queryRunner.dropIndex("task_links", "idx_task_link_user_id");
        await queryRunner.dropTable("task_links", true);
    }
}
