import { TaskPriority } from "@utils/enums/taskPriority";
import { MigrationInterface, QueryRunner, Table, TableForeignKey, TableIndex } from "typeorm";

export class CreateTasksTable1796954587476 implements MigrationInterface {
    name = "CreateTasksTable1796954587476";

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.createTable(
            new Table({
                name: "tasks",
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
                        name: "is_done",
                        type: "boolean",
                        default: false,
                        isNullable: false,
                    },
                    {
                        name: "title",
                        type: "varchar",
                        length: "255",
                        isNullable: false,
                    },
                    {
                        name: "description",
                        type: "varchar",
                        length: "512",
                        isNullable: true,
                    },
                    {
                        name: "priority",
                        type: "enum",
                        enum: Object.values(TaskPriority),
                        default: "'MEDIUM'",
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
                foreignKeys: [
                    new TableForeignKey({
                        name: "fk_task_user",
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
            "tasks",
            new TableIndex({
                name: "idx_tasks_user_id",
                columnNames: ["user_id"],
            }),
        );

        await queryRunner.query(`GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE tasks TO abelalves`);

        await queryRunner.query(`ALTER TABLE tasks ENABLE ROW LEVEL SECURITY`);
        await queryRunner.query(`ALTER TABLE tasks FORCE ROW LEVEL SECURITY`);

        await queryRunner.query(`
            CREATE POLICY tasks_owner_select ON tasks
                FOR SELECT
                TO abelalves
                USING (user_id = current_user_id() AND is_user_premium())
        `);

        await queryRunner.query(`
            CREATE POLICY tasks_owner_insert ON tasks
                FOR INSERT
                TO abelalves
                WITH CHECK (user_id = current_user_id() AND is_user_premium())
        `);

        await queryRunner.query(`
            CREATE POLICY tasks_owner_update ON tasks
                FOR UPDATE
                TO abelalves
                USING (user_id = current_user_id() AND is_user_premium())
                WITH CHECK (user_id = current_user_id() AND is_user_premium())
        `);

        await queryRunner.query(`
            CREATE POLICY tasks_owner_delete ON tasks
                FOR DELETE
                TO abelalves
                USING (user_id = current_user_id() AND is_user_premium())
        `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP POLICY IF EXISTS tasks_owner_delete ON tasks`);
        await queryRunner.query(`DROP POLICY IF EXISTS tasks_owner_update ON tasks`);
        await queryRunner.query(`DROP POLICY IF EXISTS tasks_owner_insert ON tasks`);
        await queryRunner.query(`DROP POLICY IF EXISTS tasks_owner_select ON tasks`);
        await queryRunner.query(`DROP TYPE IF EXISTS tasks_priority_enum`);
        await queryRunner.dropIndex("tasks", "idx_tasks_user_id");
        await queryRunner.dropTable("tasks", true);
    }
}
