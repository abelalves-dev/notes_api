import { QueryRunner, TableColumn, TableIndex } from "typeorm";

import { AddUsernameToUser1796990118409 } from "../1796990118409-AddUsernameToUser";

type MockedQueryRunner = {
    addColumn: jest.Mock;
    createIndex: jest.Mock;
    dropIndex: jest.Mock;
    dropColumn: jest.Mock;
};

describe("AddUsernameToUser1796990118409", () => {
    let migration: AddUsernameToUser1796990118409;
    let queryRunner: MockedQueryRunner;

    beforeEach(() => {
        queryRunner = {
            addColumn: jest.fn().mockResolvedValue(undefined),
            createIndex: jest.fn().mockResolvedValue(undefined),
            dropIndex: jest.fn().mockResolvedValue(undefined),
            dropColumn: jest.fn().mockResolvedValue(undefined),
        };

        migration = new AddUsernameToUser1796990118409();
    });

    const runUp = () => migration.up(queryRunner as unknown as QueryRunner);
    const runDown = () => migration.down(queryRunner as unknown as QueryRunner);

    describe("up", () => {
        it("adds the username column to users", async () => {
            await runUp();

            expect(queryRunner.addColumn).toHaveBeenCalledTimes(1);

            const [table, column] = queryRunner.addColumn.mock.calls[0] as [string, TableColumn];

            expect(table).toBe("users");
            expect(column).toBeInstanceOf(TableColumn);
            expect(column.name).toBe("username");
            expect(column.type).toBe("varchar");
            expect(column.length).toBe("64");
            expect(column.isNullable).toBe(false);
        });

        it("creates a unique index on username", async () => {
            await runUp();

            expect(queryRunner.createIndex).toHaveBeenCalledTimes(1);

            const [table, index] = queryRunner.createIndex.mock.calls[0] as [string, TableIndex];

            expect(table).toBe("users");
            expect(index).toBeInstanceOf(TableIndex);
            expect(index.name).toBe("idx_user_username_unique");
            expect(index.columnNames).toEqual(["username"]);
            expect(index.isUnique).toBe(true);
        });

        it("adds the column before creating the index", async () => {
            await runUp();

            const firstAddColumnOrder = queryRunner.addColumn.mock.invocationCallOrder[0];
            const firstCreateIndexOrder = queryRunner.createIndex.mock.invocationCallOrder[0];

            expect(firstAddColumnOrder).toBeLessThan(firstCreateIndexOrder);
        });
    });

    describe("down", () => {
        it("drops the unique index on username", async () => {
            await runDown();

            expect(queryRunner.dropIndex).toHaveBeenCalledTimes(1);
            expect(queryRunner.dropIndex).toHaveBeenCalledWith("users", "idx_user_username_unique");
        });

        it("drops the username column", async () => {
            await runDown();

            expect(queryRunner.dropColumn).toHaveBeenCalledTimes(1);
            expect(queryRunner.dropColumn).toHaveBeenCalledWith("users", "username");
        });

        it("drops the index before dropping the column", async () => {
            await runDown();

            const firstDropIndexOrder = queryRunner.dropIndex.mock.invocationCallOrder[0];
            const firstDropColumnOrder = queryRunner.dropColumn.mock.invocationCallOrder[0];

            expect(firstDropIndexOrder).toBeLessThan(firstDropColumnOrder);
        });
    });
});
