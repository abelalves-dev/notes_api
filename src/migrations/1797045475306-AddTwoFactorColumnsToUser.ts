import { MigrationInterface, QueryRunner, TableColumn } from "typeorm";

export class AddTwoFactorColumnsToUser1797045475306 implements MigrationInterface {
    name = "AddTwoFactorColumnsToUser1797045475306";

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.addColumn(
            "users",
            new TableColumn({
                name: "two_factor_enable",
                type: "boolean",
                isNullable: false,
                default: false,
            }),
        );

        await queryRunner.addColumn(
            "users",
            new TableColumn({
                name: "two_factor_secret",
                type: "varchar",
                length: "400",
                isNullable: true,
            }),
        );

        await queryRunner.addColumn(
            "users",
            new TableColumn({
                name: "two_factor_recovery_codes",
                type: "varchar",
                length: "1024",
                isNullable: true,
            }),
        );
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.dropColumn("users", "two_factor_recovery_codes");
        await queryRunner.dropColumn("users", "two_factor_secret");
        await queryRunner.dropColumn("users", "two_factor_enable");
    }
}
