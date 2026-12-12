import { AppDataSource } from "@config/data-source";
import { UserType } from "@utils/enums/userType";
import type { EntityManager } from "typeorm";

import { type NoteContext, noteContext } from "../NoteContext";

type Transaction = typeof AppDataSource.transaction;

describe("noteContext", () => {
    const query = jest.fn();
    const manager = { query } as unknown as EntityManager;
    const context: NoteContext = {
        id: "f47ac10b-58cc-4372-a567-0e02b2c3d479",
        fullName: "John Doe",
        typeUser: UserType.BASIC,
    };

    let transactionSpy: jest.SpyInstance;

    beforeEach(() => {
        query.mockReset().mockResolvedValue([]);

        const runInTransaction = (
            callback: (entityManager: EntityManager) => Promise<unknown>,
        ): Promise<unknown> => callback(manager);

        transactionSpy = jest
            .spyOn(AppDataSource, "transaction")
            .mockImplementation(runInTransaction as unknown as Transaction);
    });

    afterEach(() => {
        transactionSpy.mockRestore();
    });

    it("runs the transition inside a transaction", async () => {
        const transition = jest.fn().mockResolvedValue("result");

        await expect(noteContext(context, transition)).resolves.toBe("result");

        expect(transactionSpy).toHaveBeenCalledTimes(1);
        expect(transition).toHaveBeenCalledTimes(1);
        expect(transition).toHaveBeenCalledWith(manager);
    });

    it("injects the context id into app.current_user_id before running the transition", async () => {
        const transition = jest.fn().mockResolvedValue(undefined);

        await noteContext(context, transition);

        expect(query).toHaveBeenCalledWith("SELECT set_config('app.current_user_id', $1, true)", [
            context.id,
        ]);
        expect(query.mock.invocationCallOrder[0]).toBeLessThan(
            transition.mock.invocationCallOrder[0],
        );
    });

    it("returns the value produced by an asynchronous transition", async () => {
        const transition = jest.fn().mockResolvedValue({ id: "transition-result" });

        await expect(noteContext(context, transition)).resolves.toEqual({
            id: "transition-result",
        });
    });

    it("returns the value produced by a synchronous transition", async () => {
        const transition = jest.fn().mockReturnValue("sync-result");

        await expect(noteContext(context, transition)).resolves.toBe("sync-result");
    });

    it("rejects and skips the transition when setting the current user fails", async () => {
        const failure = new Error("set_config failed");
        const transition = jest.fn();

        query.mockRejectedValueOnce(failure);

        await expect(noteContext(context, transition)).rejects.toBe(failure);
        expect(transition).not.toHaveBeenCalled();
    });

    it("rejects when the transition fails", async () => {
        const failure = new Error("transition failed");
        const transition = jest.fn().mockRejectedValue(failure);

        await expect(noteContext(context, transition)).rejects.toBe(failure);
    });
});
