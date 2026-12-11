import { MigrationInterface, QueryRunner, TableIndex } from "typeorm";

export class MakeCategoryAndNoteUniqueIndexesPartial1796951970606 implements MigrationInterface {
    name = "MakeCategoryAndNoteUniqueIndexesPartial1796951970606";

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.dropIndex("categories", "idx_category_user_name_unique");
        await queryRunner.createIndex(
            "categories",
            new TableIndex({
                name: "idx_category_user_name_unique",
                columnNames: ["user_id", "name"],
                isUnique: true,
                where: `"deleted_at" IS NULL`,
            }),
        );

        await queryRunner.dropIndex("notes", "idx_note_user_title_unique");
        await queryRunner.createIndex(
            "notes",
            new TableIndex({
                name: "idx_note_user_title_unique",
                columnNames: ["user_id", "title"],
                isUnique: true,
                where: `"deleted_at" IS NULL`,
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
                name: "idx_note_user_title_unique",
                columnNames: ["user_id", "title"],
                isUnique: true,
            }),
        );

        await queryRunner.dropIndex("categories", "idx_category_user_name_unique");
        await queryRunner.createIndex(
            "categories",
            new TableIndex({
                name: "idx_category_user_name_unique",
                columnNames: ["user_id", "name"],
                isUnique: true,
            }),
        );

        await queryRunner.query(
            `GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE categories TO abelalves`,
        );
        await queryRunner.query(`GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE notes TO abelalves`);
    }
}
