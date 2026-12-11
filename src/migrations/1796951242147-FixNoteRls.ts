import { MigrationInterface, QueryRunner, TableColumn, TableForeignKey, TableIndex } from "typeorm";

export class FixNoteRls1796951242147 implements MigrationInterface {
    name = "FixNoteRls1796951242147";

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.addColumn(
            "notes",
            new TableColumn({
                name: "user_id",
                type: "uuid",
                isNullable: false,
            }),
        );

        await queryRunner.createForeignKey(
            "notes",
            new TableForeignKey({
                name: "fk_note_user",
                columnNames: ["user_id"],
                referencedTableName: "users",
                referencedColumnNames: ["id"],
                onDelete: "CASCADE",
                onUpdate: "CASCADE",
            }),
        );

        await queryRunner.createIndex(
            "notes",
            new TableIndex({
                name: "idx_note_user_id",
                columnNames: ["user_id"],
            }),
        );

        await queryRunner.query(`GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE notes TO abelalves`);

        await queryRunner.query(`DROP POLICY IF EXISTS notes_authenticated_delete ON notes`);
        await queryRunner.query(`DROP POLICY IF EXISTS notes_authenticated_update ON notes`);
        await queryRunner.query(`DROP POLICY IF EXISTS notes_authenticated_insert ON notes`);
        await queryRunner.query(`DROP POLICY IF EXISTS notes_authenticated_select ON notes`);

        await queryRunner.query(`
            CREATE POLICY notes_owner_select ON notes
                FOR SELECT
                TO abelalves
                USING (user_id = current_user_id())
        `);

        await queryRunner.query(`
            CREATE POLICY notes_owner_insert ON notes
                FOR INSERT
                TO abelalves
                WITH CHECK (user_id = current_user_id())
        `);

        await queryRunner.query(`
            CREATE POLICY notes_owner_update ON notes
                FOR UPDATE
                TO abelalves
                USING (user_id = current_user_id())
                WITH CHECK (user_id = current_user_id())
        `);

        await queryRunner.query(`
            CREATE POLICY notes_owner_delete ON notes
                FOR DELETE
                TO abelalves
                USING (user_id = current_user_id())
        `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP POLICY IF EXISTS notes_owner_delete ON notes`);
        await queryRunner.query(`DROP POLICY IF EXISTS notes_owner_update ON notes`);
        await queryRunner.query(`DROP POLICY IF EXISTS notes_owner_insert ON notes`);
        await queryRunner.query(`DROP POLICY IF EXISTS notes_owner_select ON notes`);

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

        await queryRunner.dropIndex("notes", "idx_note_user_id");
        await queryRunner.dropForeignKey("notes", "fk_note_user");
        await queryRunner.dropColumn("notes", "user_id");

        await queryRunner.query(`GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE notes TO abelalves`);
    }
}
