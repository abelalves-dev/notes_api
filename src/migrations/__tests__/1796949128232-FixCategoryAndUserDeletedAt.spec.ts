import { QueryRunner, TableColumn } from "typeorm";

import { FixCategoryAndUserDeletedAt1796949128232 } from "../1796949128232-FixCategoryAndUserDeletedAt";

type MockedQueryRunner = {
    query: jest.Mock;
    changeColumn: jest.Mock;
};

describe("FixCategoryAndUserDeletedAt1796949128232", () => {
    let migration: FixCategoryAndUserDeletedAt1796949128232;
    let queryRunner: MockedQueryRunner;

    const executedSql = (): string[] => queryRunner.query.mock.calls.map(([sql]) => String(sql));

    const findQuery = (fragment: string): string | undefined =>
        executedSql().find((sql) => sql.includes(fragment));

    const changedColumns = (): Array<[string, string, TableColumn]> =>
        queryRunner.changeColumn.mock.calls.map((call) => call as [string, string, TableColumn]);

    beforeEach(() => {
        queryRunner = {
            query: jest.fn().mockResolvedValue(undefined),
            changeColumn: jest.fn().mockResolvedValue(undefined),
        };

        migration = new FixCategoryAndUserDeletedAt1796949128232();
    });

    const runUp = () => migration.up(queryRunner as unknown as QueryRunner);
    const runDown = () => migration.down(queryRunner as unknown as QueryRunner);

    describe("up", () => {
        it("makes users.deleted_at nullable", async () => {
            await runUp();

            const [table, oldColumn, newColumn] = changedColumns()[0];

            expect(table).toBe("users");
            expect(oldColumn).toBe("deleted_at");
            expect(newColumn).toBeInstanceOf(TableColumn);
            expect(newColumn.name).toBe("deleted_at");
            expect(newColumn.type).toBe("timestamp");
            expect(newColumn.isNullable).toBe(true);
        });

        it("makes categories.deleted_at nullable", async () => {
            await runUp();

            const [table, oldColumn, newColumn] = changedColumns()[1];

            expect(table).toBe("categories");
            expect(oldColumn).toBe("deleted_at");
            expect(newColumn).toBeInstanceOf(TableColumn);
            expect(newColumn.name).toBe("deleted_at");
            expect(newColumn.type).toBe("timestamp");
            expect(newColumn.isNullable).toBe(true);
        });

        it("changes exactly one column per table", async () => {
            await runUp();

            expect(queryRunner.changeColumn).toHaveBeenCalledTimes(2);
            expect(changedColumns().map(([table]) => table)).toEqual(["users", "categories"]);
        });

        it("grants the required privileges on both tables", async () => {
            await runUp();

            const grant = findQuery("GRANT");

            expect(grant).toBeDefined();
            expect(grant).toContain("SELECT, INSERT, UPDATE, DELETE");
            expect(grant).toContain("TO abelalves");
            expect(findQuery("ON TABLE users")).toBeDefined();
            expect(findQuery("ON TABLE categories")).toBeDefined();
        });
    });

    describe("down", () => {
        it("restores categories.deleted_at as NOT NULL", async () => {
            await runDown();

            const [table, oldColumn, newColumn] = changedColumns()[0];

            expect(table).toBe("categories");
            expect(oldColumn).toBe("deleted_at");
            expect(newColumn.name).toBe("deleted_at");
            expect(newColumn.type).toBe("timestamp");
            expect(newColumn.isNullable).toBe(false);
        });

        it("restores users.deleted_at as NOT NULL", async () => {
            await runDown();

            const [table, oldColumn, newColumn] = changedColumns()[1];

            expect(table).toBe("users");
            expect(oldColumn).toBe("deleted_at");
            expect(newColumn.name).toBe("deleted_at");
            expect(newColumn.type).toBe("timestamp");
            expect(newColumn.isNullable).toBe(false);
        });

        it("grants the required privileges on both tables", async () => {
            await runDown();

            expect(findQuery("ON TABLE users")).toBeDefined();
            expect(findQuery("ON TABLE categories")).toBeDefined();
        });
    });
});
