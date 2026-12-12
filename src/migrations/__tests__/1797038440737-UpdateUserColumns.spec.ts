import { QueryRunner, TableColumn, TableIndex } from "typeorm";

import { UpdateUserColumns1797038440737 } from "../1797038440737-UpdateUserColumns";

type MockedQueryRunner = {
    changeColumn: jest.Mock;
    createIndex: jest.Mock;
};

describe("UpdateUserColumns1797038440737", () => {
    let migration: UpdateUserColumns1797038440737;
    let queryRunner: MockedQueryRunner;

    const changedColumns = (): Array<[string, string, TableColumn]> =>
        queryRunner.changeColumn.mock.calls.map((call) => call as [string, string, TableColumn]);

    const findChangedColumn = (name: string): TableColumn | undefined =>
        changedColumns().find(([, oldColumn]) => oldColumn === name)?.[2];

    beforeEach(() => {
        queryRunner = {
            changeColumn: jest.fn().mockResolvedValue(undefined),
            createIndex: jest.fn().mockResolvedValue(undefined),
        };

        migration = new UpdateUserColumns1797038440737();
    });

    const runUp = () => migration.up(queryRunner as unknown as QueryRunner);
    const runDown = () => migration.down(queryRunner as unknown as QueryRunner);

    describe("up", () => {
        it("widens users.full_name to varchar(255)", async () => {
            await runUp();

            const column = findChangedColumn("full_name");

            expect(column).toBeInstanceOf(TableColumn);
            expect(column?.name).toBe("full_name");
            expect(column?.type).toBe("varchar");
            expect(column?.length).toBe("255");
            expect(column?.isNullable).toBe(false);
        });

        it("widens users.email to varchar(255) and keeps it unique", async () => {
            await runUp();

            const column = findChangedColumn("email");

            expect(column).toBeInstanceOf(TableColumn);
            expect(column?.name).toBe("email");
            expect(column?.type).toBe("varchar");
            expect(column?.length).toBe("255");
            expect(column?.isNullable).toBe(false);
            expect(column?.isUnique).toBe(true);
        });

        it("widens users.password to varchar(100)", async () => {
            await runUp();

            const column = findChangedColumn("password");

            expect(column).toBeInstanceOf(TableColumn);
            expect(column?.name).toBe("password");
            expect(column?.type).toBe("varchar");
            expect(column?.length).toBe("100");
            expect(column?.isNullable).toBe(false);
        });

        it("changes only the three user columns", async () => {
            await runUp();

            expect(queryRunner.changeColumn).toHaveBeenCalledTimes(3);
            expect(changedColumns().map(([table]) => table)).toEqual(["users", "users", "users"]);
            expect(changedColumns().map(([, oldColumn]) => oldColumn)).toEqual([
                "full_name",
                "email",
                "password",
            ]);
        });

        it("recreates the unique index dropped when email is changed", async () => {
            await runUp();

            expect(queryRunner.createIndex).toHaveBeenCalledTimes(1);

            const [table, index] = queryRunner.createIndex.mock.calls[0] as [string, TableIndex];

            expect(table).toBe("users");
            expect(index).toBeInstanceOf(TableIndex);
            expect(index.name).toBe("idx_user_email_unique");
            expect(index.columnNames).toEqual(["email"]);
            expect(index.isUnique).toBe(true);
        });

        it("recreates the index after changing the email column", async () => {
            await runUp();

            const emailChangeOrder =
                queryRunner.changeColumn.mock.invocationCallOrder[
                    changedColumns().findIndex(([, oldColumn]) => oldColumn === "email")
                ];
            const createIndexOrder = queryRunner.createIndex.mock.invocationCallOrder[0];

            expect(emailChangeOrder).toBeLessThan(createIndexOrder);
        });
    });

    describe("down", () => {
        it("restores users.full_name without a length", async () => {
            await runDown();

            const column = findChangedColumn("full_name");

            expect(column).toBeInstanceOf(TableColumn);
            expect(column?.type).toBe("varchar");
            expect(column?.length).toBe("");
            expect(column?.isNullable).toBe(false);
        });

        it("restores users.email without a length and keeps it unique", async () => {
            await runDown();

            const column = findChangedColumn("email");

            expect(column).toBeInstanceOf(TableColumn);
            expect(column?.type).toBe("varchar");
            expect(column?.length).toBe("");
            expect(column?.isNullable).toBe(false);
            expect(column?.isUnique).toBe(true);
        });

        it("restores users.password without a length", async () => {
            await runDown();

            const column = findChangedColumn("password");

            expect(column).toBeInstanceOf(TableColumn);
            expect(column?.type).toBe("varchar");
            expect(column?.length).toBe("");
            expect(column?.isNullable).toBe(false);
        });

        it("recreates the unique index on email", async () => {
            await runDown();

            expect(queryRunner.createIndex).toHaveBeenCalledTimes(1);

            const [, index] = queryRunner.createIndex.mock.calls[0] as [string, TableIndex];

            expect(index.name).toBe("idx_user_email_unique");
            expect(index.columnNames).toEqual(["email"]);
            expect(index.isUnique).toBe(true);
        });
    });
});
