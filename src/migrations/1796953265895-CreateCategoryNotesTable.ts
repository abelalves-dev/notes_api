import { MigrationInterface, QueryRunner, Table, TableForeignKey, TableIndex } from "typeorm";

export class CreateCategoryNotesTable1796953265895 implements MigrationInterface {
    name = "CreateCategoryNotesTable1796953265895";

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.createTable(
            new Table({
                name: "category_notes",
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
                        name: "note_id",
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
                        name: "fk_category_note_user",
                        columnNames: ["user_id"],
                        referencedTableName: "users",
                        referencedColumnNames: ["id"],
                        onDelete: "CASCADE",
                        onUpdate: "CASCADE",
                    }),
                    new TableForeignKey({
                        name: "fk_category_note_category",
                        columnNames: ["category_id"],
                        referencedTableName: "categories",
                        referencedColumnNames: ["id"],
                        onDelete: "CASCADE",
                        onUpdate: "CASCADE",
                    }),
                    new TableForeignKey({
                        name: "fk_category_note_note",
                        columnNames: ["note_id"],
                        referencedTableName: "notes",
                        referencedColumnNames: ["id"],
                        onDelete: "CASCADE",
                        onUpdate: "CASCADE",
                    }),
                ],
            }),
            true,
        );

        await queryRunner.createIndex(
            "category_notes",
            new TableIndex({
                name: "idx_category_notes_user_id",
                columnNames: ["user_id"],
            }),
        );

        await queryRunner.createIndex(
            "category_notes",
            new TableIndex({
                name: "idx_category_notes_category_id",
                columnNames: ["category_id"],
            }),
        );

        await queryRunner.createIndex(
            "category_notes",
            new TableIndex({
                name: "idx_category_notes_note_id",
                columnNames: ["note_id"],
            }),
        );

        await queryRunner.query(
            `GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE category_notes TO abelalves`,
        );

        await queryRunner.query(`ALTER TABLE category_notes ENABLE ROW LEVEL SECURITY`);
        await queryRunner.query(`ALTER TABLE category_notes FORCE ROW LEVEL SECURITY`);

        await queryRunner.query(`
            CREATE POLICY category_notes_owner_select ON category_notes
                FOR SELECT
                TO abelalves
                USING (user_id = current_user_id())
        `);

        await queryRunner.query(`
            CREATE POLICY category_notes_owner_insert ON category_notes
                FOR INSERT
                TO abelalves
                WITH CHECK (user_id = current_user_id())
        `);

        await queryRunner.query(`
            CREATE POLICY category_notes_owner_update ON category_notes
                FOR UPDATE
                TO abelalves
                USING (user_id = current_user_id())
                WITH CHECK (user_id = current_user_id())
        `);

        await queryRunner.query(`
            CREATE POLICY category_notes_owner_delete ON category_notes
                FOR DELETE
                TO abelalves
                USING (user_id = current_user_id())
        `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(
            `DROP POLICY IF EXISTS category_notes_owner_delete ON category_notes`,
        );
        await queryRunner.query(
            `DROP POLICY IF EXISTS category_notes_owner_update ON category_notes`,
        );
        await queryRunner.query(
            `DROP POLICY IF EXISTS category_notes_owner_insert ON category_notes`,
        );
        await queryRunner.query(
            `DROP POLICY IF EXISTS category_notes_owner_select ON category_notes`,
        );
        await queryRunner.dropIndex("category_notes", "idx_category_notes_note_id");
        await queryRunner.dropIndex("category_notes", "idx_category_notes_category_id");
        await queryRunner.dropIndex("category_notes", "idx_category_notes_user_id");
        await queryRunner.dropTable("category_notes", true);
    }
}
