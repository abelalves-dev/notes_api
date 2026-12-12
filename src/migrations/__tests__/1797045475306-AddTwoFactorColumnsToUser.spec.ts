import { QueryRunner, TableColumn } from "typeorm";

import { AddTwoFactorColumnsToUser1797045475306 } from "../1797045475306-AddTwoFactorColumnsToUser";

type MockedQueryRunner = {
    addColumn: jest.Mock;
    dropColumn: jest.Mock;
};

describe("AddTwoFactorColumnsToUser1797045475306", () => {
    let migration: AddTwoFactorColumnsToUser1797045475306;
    let queryRunner: MockedQueryRunner;

    const addedColumns = (): Array<[string, TableColumn]> =>
        queryRunner.addColumn.mock.calls.map((call) => call as [string, TableColumn]);

    const findAddedColumn = (name: string): TableColumn | undefined =>
        addedColumns().find(([, column]) => column.name === name)?.[1];

    beforeEach(() => {
        queryRunner = {
            addColumn: jest.fn().mockResolvedValue(undefined),
            dropColumn: jest.fn().mockResolvedValue(undefined),
        };

        migration = new AddTwoFactorColumnsToUser1797045475306();
    });

    const runUp = () => migration.up(queryRunner as unknown as QueryRunner);
    const runDown = () => migration.down(queryRunner as unknown as QueryRunner);

    describe("up", () => {
        it("adds the two_factor_enable column as boolean NOT NULL default false", async () => {
            await runUp();

            const column = findAddedColumn("two_factor_enable");

            expect(column).toBeInstanceOf(TableColumn);
            expect(column?.type).toBe("boolean");
            expect(column?.isNullable).toBe(false);
            expect(column?.default).toBe(false);
        });

        it("adds the two_factor_secret column as varchar(400) nullable", async () => {
            await runUp();

            const column = findAddedColumn("two_factor_secret");

            expect(column).toBeInstanceOf(TableColumn);
            expect(column?.type).toBe("varchar");
            expect(column?.length).toBe("400");
            expect(column?.isNullable).toBe(true);
        });

        it("adds the two_factor_recovery_codes column as varchar(1024) nullable", async () => {
            await runUp();

            const column = findAddedColumn("two_factor_recovery_codes");

            expect(column).toBeInstanceOf(TableColumn);
            expect(column?.type).toBe("varchar");
            expect(column?.length).toBe("1024");
            expect(column?.isNullable).toBe(true);
        });

        it("adds exactly the three columns to users", async () => {
            await runUp();

            expect(queryRunner.addColumn).toHaveBeenCalledTimes(3);
            expect(addedColumns().map(([table]) => table)).toEqual(["users", "users", "users"]);
            expect(addedColumns().map(([, column]) => column.name)).toEqual([
                "two_factor_enable",
                "two_factor_secret",
                "two_factor_recovery_codes",
            ]);
        });
    });

    describe("down", () => {
        it("drops every added column", async () => {
            await runDown();

            expect(queryRunner.dropColumn).toHaveBeenCalledTimes(3);
            expect(queryRunner.dropColumn.mock.calls).toEqual([
                ["users", "two_factor_recovery_codes"],
                ["users", "two_factor_secret"],
                ["users", "two_factor_enable"],
            ]);
        });
    });
});
