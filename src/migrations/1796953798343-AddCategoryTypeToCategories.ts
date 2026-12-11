import { CategoryType } from "@utils/enums/categoryType";
import { MigrationInterface, QueryRunner, TableColumn } from "typeorm";

export class AddCategoryTypeToCategories1796953798343 implements MigrationInterface {
    name = "AddCategoryTypeToCategories1796953798343";

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.addColumn(
            "categories",
            new TableColumn({
                name: "category_type",
                type: "enum",
                enum: Object.values(CategoryType),
                isNullable: false,
            }),
        );

        await queryRunner.query(
            `GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE categories TO abelalves`,
        );
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.dropColumn("categories", "category_type");

        await queryRunner.query(
            `GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE categories TO abelalves`,
        );
    }
}
