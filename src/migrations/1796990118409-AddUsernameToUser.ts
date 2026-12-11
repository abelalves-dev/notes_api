import { MigrationInterface, QueryRunner, TableColumn, TableIndex } from "typeorm";

export class AddUsernameToUser1796990118409 implements MigrationInterface {
    name = "AddUsernameToUser1796990118409";

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.addColumn(
            "users",
            new TableColumn({
                name: "username",
                type: "varchar",
                length: "64",
                isNullable: false,
            }),
        );

        await queryRunner.createIndex(
            "users",
            new TableIndex({
                name: "idx_user_username_unique",
                columnNames: ["username"],
                isUnique: true,
            }),
        );
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.dropIndex("users", "idx_user_username_unique");
        await queryRunner.dropColumn("users", "username");
    }
}
