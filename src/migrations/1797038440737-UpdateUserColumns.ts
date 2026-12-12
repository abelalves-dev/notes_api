import { MigrationInterface, QueryRunner, TableColumn, TableIndex } from "typeorm";

export class UpdateUserColumns1797038440737 implements MigrationInterface {
    name = "UpdateUserColumns1797038440737";

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.changeColumn(
            "users",
            "full_name",
            new TableColumn({
                name: "full_name",
                type: "varchar",
                length: "255",
                isNullable: false,
            }),
        );

        await queryRunner.changeColumn(
            "users",
            "email",
            new TableColumn({
                name: "email",
                type: "varchar",
                length: "255",
                isNullable: false,
                isUnique: true,
            }),
        );

        await queryRunner.changeColumn(
            "users",
            "password",
            new TableColumn({
                name: "password",
                type: "varchar",
                length: "100",
                isNullable: false,
            }),
        );

        await queryRunner.createIndex(
            "users",
            new TableIndex({
                name: "idx_user_email_unique",
                columnNames: ["email"],
                isUnique: true,
            }),
        );
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.changeColumn(
            "users",
            "password",
            new TableColumn({
                name: "password",
                type: "varchar",
                isNullable: false,
            }),
        );

        await queryRunner.changeColumn(
            "users",
            "email",
            new TableColumn({
                name: "email",
                type: "varchar",
                isNullable: false,
                isUnique: true,
            }),
        );

        await queryRunner.changeColumn(
            "users",
            "full_name",
            new TableColumn({
                name: "full_name",
                type: "varchar",
                isNullable: false,
            }),
        );

        await queryRunner.createIndex(
            "users",
            new TableIndex({
                name: "idx_user_email_unique",
                columnNames: ["email"],
                isUnique: true,
            }),
        );
    }
}
