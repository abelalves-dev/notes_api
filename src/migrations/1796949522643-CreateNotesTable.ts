import { MigrationInterface, QueryRunner, Table, TableIndex } from "typeorm";

export class CreateNotesTable1796949522643 implements MigrationInterface {
    name = "CreateNotesTable1796949522643";

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.createTable(
            new Table({
                name: "notes",
                columns: [
                    {
                        name: "id",
                        type: "uuid",
                        isPrimary: true,
                        generationStrategy: "uuid",
                        default: "uuid_generate_v4()",
                    },
                    {
                        name: "title",
                        type: "varchar",
                        length: "255",
                        isNullable: false,
                    },
                    {
                        name: "content",
                        type: "text",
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
            "notes",
            new TableIndex({
                name: "idx_note_title_unique",
                columnNames: ["title"],
                isUnique: true,
            }),
        );

        await queryRunner.query(`GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE notes TO abelalves`);

        await queryRunner.query(`ALTER TABLE notes ENABLE ROW LEVEL SECURITY`);
        await queryRunner.query(`ALTER TABLE notes FORCE ROW LEVEL SECURITY`);

        await queryRunner.query(`
            CREATE OR REPLACE FUNCTION authorize_user_basic_or_premium()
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

        await queryRunner.query(`
            CREATE POLICY notes_authenticated_select ON notes
                FOR SELECT
                TO abelalves
                USING (current_user_id() IS NOT NULL)
        `);

        await queryRunner.query(`
            CREATE POLICY notes_authenticated_insert ON notes
                FOR INSERT
                TO abelalves
                WITH CHECK (current_user_id() IS NOT NULL)
        `);

        await queryRunner.query(`
            CREATE POLICY notes_authenticated_update ON notes
                FOR UPDATE
                TO abelalves
                USING (current_user_id() IS NOT NULL)
                WITH CHECK (current_user_id() IS NOT NULL)
        `);

        await queryRunner.query(`
            CREATE POLICY notes_authenticated_delete ON notes
                FOR DELETE
                TO abelalves
                USING (current_user_id() IS NOT NULL)
        `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP POLICY IF EXISTS notes_authenticated_delete ON notes`);
        await queryRunner.query(`DROP POLICY IF EXISTS notes_authenticated_update ON notes`);
        await queryRunner.query(`DROP POLICY IF EXISTS notes_authenticated_insert ON notes`);
        await queryRunner.query(`DROP POLICY IF EXISTS notes_authenticated_select ON notes`);
        await queryRunner.query(`DROP FUNCTION IF EXISTS authorize_user_basic_or_premium`);
        await queryRunner.dropIndex("notes", "idx_note_title_unique");
        await queryRunner.dropTable("notes", true);
    }
}
