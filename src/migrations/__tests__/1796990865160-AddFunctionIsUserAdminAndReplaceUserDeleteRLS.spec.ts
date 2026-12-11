import { QueryRunner } from "typeorm";

import { AddFunctionIsUserAdminAndReplaceUserDeleteRLS1796990865160 } from "../1796990865160-AddFunctionIsUserAdminAndReplaceUserDeleteRLS";

type MockedQueryRunner = {
    query: jest.Mock;
};

describe("AddFunctionIsUserAdminAndReplaceUserDeleteRLS1796990865160", () => {
    let migration: AddFunctionIsUserAdminAndReplaceUserDeleteRLS1796990865160;
    let queryRunner: MockedQueryRunner;

    const executedSql = (): string[] => queryRunner.query.mock.calls.map(([sql]) => String(sql));

    const findQuery = (fragment: string): string | undefined =>
        executedSql().find((sql) => sql.includes(fragment));

    beforeEach(() => {
        queryRunner = {
            query: jest.fn().mockResolvedValue(undefined),
        };

        migration = new AddFunctionIsUserAdminAndReplaceUserDeleteRLS1796990865160();
    });

    const runUp = () => migration.up(queryRunner as unknown as QueryRunner);
    const runDown = () => migration.down(queryRunner as unknown as QueryRunner);

    describe("up", () => {
        it("creates the is_user_admin() function", async () => {
            await runUp();

            const fn = findQuery("CREATE OR REPLACE FUNCTION is_user_admin()");

            expect(fn).toBeDefined();
            expect(fn).toContain("RETURNS boolean");
            expect(fn).toContain("LANGUAGE sql");
            expect(fn).toContain("STABLE");
        });

        it("checks the current user and the ADMIN type", async () => {
            await runUp();

            const fn = findQuery("CREATE OR REPLACE FUNCTION is_user_admin()");

            expect(fn).toContain("id = current_user_id()");
            expect(fn).toContain("user_type = 'ADMIN'");
            expect(fn).toContain("deleted_at IS NULL");
        });

        it("uses EXISTS so it returns false when the user is missing", async () => {
            await runUp();

            const fn = findQuery("CREATE OR REPLACE FUNCTION is_user_admin()");

            expect(fn).toContain("SELECT EXISTS (");
            expect(fn).toContain("FROM users");
        });

        it("drops the users_authenticated_delete policy", async () => {
            await runUp();

            expect(
                findQuery("DROP POLICY IF EXISTS users_authenticated_delete ON users"),
            ).toBeDefined();
        });

        it("recreates the users_authenticated_delete policy restricted to admins", async () => {
            await runUp();

            const policy = findQuery("CREATE POLICY users_authenticated_delete");

            expect(policy).toBeDefined();
            expect(policy).toContain("FOR DELETE");
            expect(policy).toContain("TO abelalves");
            expect(policy).toContain("USING (is_user_admin())");
        });

        it("executes three queries", async () => {
            await runUp();

            expect(queryRunner.query).toHaveBeenCalledTimes(3);
        });
    });

    describe("down", () => {
        it("restores the users_authenticated_delete policy restricted to authenticated users", async () => {
            await runDown();

            const policy = findQuery("CREATE POLICY users_authenticated_delete");

            expect(policy).toBeDefined();
            expect(policy).toContain("FOR DELETE");
            expect(policy).toContain("TO abelalves");
            expect(policy).toContain("USING (current_user_id() IS NOT NULL)");
        });

        it("drops the is_user_admin() function", async () => {
            await runDown();

            expect(findQuery("DROP FUNCTION IF EXISTS is_user_admin()")).toBeDefined();
        });

        it("executes three queries", async () => {
            await runDown();

            expect(queryRunner.query).toHaveBeenCalledTimes(3);
        });
    });
});
