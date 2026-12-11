import { QueryRunner } from "typeorm";

import { AddFunctionIsUserPremium1796951636257 } from "../1796951636257-AddFunctionIsUserPremium";

type MockedQueryRunner = {
    query: jest.Mock;
};

describe("AddFunctionIsUserPremium1796951636257", () => {
    let migration: AddFunctionIsUserPremium1796951636257;
    let queryRunner: MockedQueryRunner;

    const executedSql = (): string[] => queryRunner.query.mock.calls.map(([sql]) => String(sql));

    const findQuery = (fragment: string): string | undefined =>
        executedSql().find((sql) => sql.includes(fragment));

    beforeEach(() => {
        queryRunner = {
            query: jest.fn().mockResolvedValue(undefined),
        };

        migration = new AddFunctionIsUserPremium1796951636257();
    });

    const runUp = () => migration.up(queryRunner as unknown as QueryRunner);
    const runDown = () => migration.down(queryRunner as unknown as QueryRunner);

    describe("up", () => {
        it("creates the is_user_premium() function", async () => {
            await runUp();

            const fn = findQuery("CREATE OR REPLACE FUNCTION is_user_premium()");

            expect(fn).toBeDefined();
            expect(fn).toContain("RETURNS boolean");
            expect(fn).toContain("LANGUAGE sql");
            expect(fn).toContain("STABLE");
        });

        it("checks the current user and the PREMIUM type", async () => {
            await runUp();

            const fn = findQuery("CREATE OR REPLACE FUNCTION is_user_premium()");

            expect(fn).toContain("id = current_user_id()");
            expect(fn).toContain("user_type = 'PREMIUM'");
            expect(fn).toContain("deleted_at IS NULL");
        });

        it("uses EXISTS so it returns false when the user is missing", async () => {
            await runUp();

            const fn = findQuery("CREATE OR REPLACE FUNCTION is_user_premium()");

            expect(fn).toContain("SELECT EXISTS (");
            expect(fn).toContain("FROM users");
        });

        it("executes a single query", async () => {
            await runUp();

            expect(queryRunner.query).toHaveBeenCalledTimes(1);
        });
    });

    describe("down", () => {
        it("drops the function if it exists", async () => {
            await runDown();

            expect(findQuery("DROP FUNCTION IF EXISTS is_user_premium()")).toBeDefined();
        });

        it("executes a single query", async () => {
            await runDown();

            expect(queryRunner.query).toHaveBeenCalledTimes(1);
        });
    });
});
