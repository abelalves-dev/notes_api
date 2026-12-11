import { MigrationInterface, QueryRunner, TableColumn } from "typeorm";

export class FixCategoryAndUserDeletedAt1796949128232 implements MigrationInterface {
    name = "FixCategoryAndUserDeletedAt1796949128232";

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.changeColumn(
            "users",
            "deleted_at",
            new TableColumn({
                name: "deleted_at",
                type: "timestamp",
                isNullable: true,
            }),
        );

        await queryRunner.changeColumn(
            "categories",
            "deleted_at",
            new TableColumn({
                name: "deleted_at",
                type: "timestamp",
                isNullable: true,
            }),
        );

        await queryRunner.query(`GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE users TO abelalves`);
        await queryRunner.query(
            `GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE categories TO abelalves`,
        );
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.changeColumn(
            "categories",
            "deleted_at",
            new TableColumn({
                name: "deleted_at",
                type: "timestamp",
                isNullable: false,
            }),
        );

        await queryRunner.changeColumn(
            "users",
            "deleted_at",
            new TableColumn({
                name: "deleted_at",
                type: "timestamp",
                isNullable: false,
            }),
        );

        await queryRunner.query(`GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE users TO abelalves`);
        await queryRunner.query(
            `GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE categories TO abelalves`,
        );
    }
}
