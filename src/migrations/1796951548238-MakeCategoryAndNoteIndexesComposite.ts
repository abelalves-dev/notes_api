import { MigrationInterface, QueryRunner, TableIndex } from "typeorm";

export class MakeCategoryAndNoteIndexesComposite1796951548238 implements MigrationInterface {
    name = "MakeCategoryAndNoteIndexesComposite1796951548238";

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.dropIndex("categories", "idx_category_name_unique");
        await queryRunner.createIndex(
            "categories",
            new TableIndex({
                name: "idx_category_user_name_unique",
                columnNames: ["user_id", "name"],
                isUnique: true,
            }),
        );

        await queryRunner.dropIndex("notes", "idx_note_title_unique");
        await queryRunner.createIndex(
            "notes",
            new TableIndex({
                name: "idx_note_user_title_unique",
                columnNames: ["user_id", "title"],
                isUnique: true,
            }),
        );

        await queryRunner.query(
            `GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE categories TO abelalves`,
        );
        await queryRunner.query(`GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE notes TO abelalves`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.dropIndex("notes", "idx_note_user_title_unique");
        await queryRunner.createIndex(
            "notes",
            new TableIndex({
                name: "idx_note_title_unique",
                columnNames: ["title"],
                isUnique: true,
            }),
        );

        await queryRunner.dropIndex("categories", "idx_category_user_name_unique");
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
        await queryRunner.query(`GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE notes TO abelalves`);
    }
}
