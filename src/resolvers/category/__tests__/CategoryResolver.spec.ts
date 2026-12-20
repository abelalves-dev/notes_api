import "reflect-metadata";

import {
    CATEGORY_CREATE_FAILED,
    CATEGORY_DELETE_FAILED,
    CATEGORY_DELETE_SUCCESS,
    CATEGORY_QUERY_FAILED,
    CATEGORY_UPDATE_FAILED,
    USER_NOT_AUTHENTICATED,
} from "@config/constatns";
import { toCategoryDTO } from "@dtos/CategoryDTO";
import { Category } from "@entities/Category";
import type { GraphQLContext } from "@middlewares/context/GraphQLContext";
import { type NoteContext } from "@middlewares/context/NoteContext";
import { CategoryResolver } from "@resolvers/category/CategoryResolver";
import { CategoryType } from "@utils/enums/categoryType";
import { UserType } from "@utils/enums/userType";
import type { Request, Response } from "express";
import { ILike } from "typeorm";

const noteContext = jest.fn();
const emFindAndCount = jest.fn();
const emCreate = jest.fn();
const emFindOneOrFail = jest.fn();
const emSave = jest.fn();
const emSoftRemove = jest.fn();

jest.mock("type-graphql", () => {
    const actual = jest.requireActual<typeof import("type-graphql")>("type-graphql");

    return {
        ...actual,
        Resolver: () => () => undefined,
        Query: () => () => undefined,
        Mutation: () => () => undefined,
        Arg: () => () => undefined,
        Ctx: () => () => undefined,
        Authorized: () => () => undefined,
    };
});

jest.mock("@middlewares/context/NoteContext", () => ({
    noteContext: (...args: unknown[]) => noteContext(...args),
}));

const USER_ID = "f47ac10b-58cc-4372-a567-0e02b2c3d479";
const CATEGORY_ID = "9b2f8a1e-3c4d-4e5f-8a9b-0c1d2e3f4a5b";

function makeUser(): NoteContext {
    return {
        id: USER_ID,
        fullName: "John Doe",
        typeUser: UserType.BASIC,
    };
}

function makeCategory(overrides: Partial<Category> = {}): Category {
    return Object.assign(new Category(), {
        id: CATEGORY_ID,
        userId: USER_ID,
        name: "Work",
        description: "Work tasks",
        categoryType: CategoryType.TASK,
        createdAt: new Date("2026-01-01T00:00:00Z"),
        ...overrides,
    });
}

function makeContext(user?: NoteContext): GraphQLContext {
    return {
        req: { headers: {} } as unknown as Request,
        res: {} as Response,
        ...(user ? { user } : {}),
    };
}

function mockEntityManager(): void {
    noteContext.mockImplementation((_context, run: (em: unknown) => unknown) =>
        Promise.resolve(
            run({
                findAndCount: emFindAndCount,
                create: emCreate,
                findOneOrFail: emFindOneOrFail,
                save: emSave,
                softRemove: emSoftRemove,
            }),
        ),
    );
}

describe("CategoryResolver", () => {
    let resolver: CategoryResolver;

    beforeEach(() => {
        resolver = new CategoryResolver();
        mockEntityManager();
        emFindAndCount.mockResolvedValue([[], 0]);
        emSave.mockImplementation(async (entity: Category) => entity);
        emSoftRemove.mockResolvedValue(undefined);
    });

    describe("categoryQuery", () => {
        it("lists the authenticated user's categories with default pagination", async () => {
            const category = makeCategory();
            emFindAndCount.mockResolvedValue([[category], 1]);

            await expect(resolver.categoryQuery(makeContext(makeUser()), {})).resolves.toEqual({
                categories: [toCategoryDTO(category)],
                total: 1,
            });

            expect(noteContext).toHaveBeenCalledWith({ id: USER_ID }, expect.any(Function));
            expect(emFindAndCount).toHaveBeenCalledWith(Category, {
                where: { userId: USER_ID },
                take: 20,
                skip: 0,
                order: { name: "ASC" },
            });
        });

        it("applies id, name, category type and pagination filters", async () => {
            const input = {
                id: CATEGORY_ID,
                name: "work",
                categoryType: CategoryType.TASK,
                limit: 5,
                offset: 10,
            };

            await resolver.categoryQuery(makeContext(makeUser()), input);

            expect(emFindAndCount).toHaveBeenCalledWith(Category, {
                where: {
                    userId: USER_ID,
                    id: CATEGORY_ID,
                    name: ILike("%work%"),
                    categoryType: CategoryType.TASK,
                },
                take: 5,
                skip: 10,
                order: { name: "ASC" },
            });
        });

        it("throws CATEGORY_QUERY_FAILED when the query fails", async () => {
            const consoleSpy = jest.spyOn(console, "error").mockImplementation(() => undefined);
            emFindAndCount.mockRejectedValue(new Error("db down"));

            await expect(resolver.categoryQuery(makeContext(makeUser()), {})).rejects.toThrow(
                CATEGORY_QUERY_FAILED,
            );
            consoleSpy.mockRestore();
        });

        it("rejects an unauthenticated request", async () => {
            await expect(resolver.categoryQuery(makeContext(), {})).rejects.toThrow(
                USER_NOT_AUTHENTICATED,
            );
            expect(noteContext).not.toHaveBeenCalled();
        });
    });

    describe("categoryCreate", () => {
        const input = {
            name: "Work",
            description: "Work tasks",
            categoryType: CategoryType.TASK,
        };

        it("creates a category for the authenticated user", async () => {
            const category = makeCategory();
            emCreate.mockReturnValue(category);

            await expect(resolver.categoryCreate(makeContext(makeUser()), input)).resolves.toEqual(
                toCategoryDTO(category),
            );

            expect(emCreate).toHaveBeenCalledWith(Category, { ...input, userId: USER_ID });
            expect(emSave).toHaveBeenCalledWith(category);
        });

        it("throws CATEGORY_CREATE_FAILED when saving fails", async () => {
            const consoleSpy = jest.spyOn(console, "error").mockImplementation(() => undefined);
            emCreate.mockReturnValue(makeCategory());
            emSave.mockRejectedValue(new Error("db down"));

            await expect(resolver.categoryCreate(makeContext(makeUser()), input)).rejects.toThrow(
                CATEGORY_CREATE_FAILED,
            );
            consoleSpy.mockRestore();
        });

        it("rejects an unauthenticated request", async () => {
            await expect(resolver.categoryCreate(makeContext(), input)).rejects.toThrow(
                USER_NOT_AUTHENTICATED,
            );
            expect(emCreate).not.toHaveBeenCalled();
        });
    });

    describe("categoryUpdate", () => {
        const idInput = { id: CATEGORY_ID };
        const input = { name: "Personal" };

        it("updates a category owned by the authenticated user", async () => {
            const category = makeCategory();
            const expected = toCategoryDTO(makeCategory({ name: "Personal" }));
            emFindOneOrFail.mockResolvedValue(category);

            await expect(
                resolver.categoryUpdate(makeContext(makeUser()), idInput, input),
            ).resolves.toEqual(expected);

            expect(emFindOneOrFail).toHaveBeenCalledWith(Category, {
                where: { id: CATEGORY_ID, userId: USER_ID },
            });
            expect(category.name).toBe("Personal");
            expect(emSave).toHaveBeenCalledWith(category);
        });

        it("throws CATEGORY_UPDATE_FAILED when the category is not found", async () => {
            const consoleSpy = jest.spyOn(console, "error").mockImplementation(() => undefined);
            emFindOneOrFail.mockRejectedValue(new Error("not found"));

            await expect(
                resolver.categoryUpdate(makeContext(makeUser()), idInput, input),
            ).rejects.toThrow(CATEGORY_UPDATE_FAILED);
            expect(emSave).not.toHaveBeenCalled();
            consoleSpy.mockRestore();
        });

        it("rejects an unauthenticated request", async () => {
            await expect(resolver.categoryUpdate(makeContext(), idInput, input)).rejects.toThrow(
                USER_NOT_AUTHENTICATED,
            );
            expect(emFindOneOrFail).not.toHaveBeenCalled();
        });
    });

    describe("categoryDelete", () => {
        const input = { id: CATEGORY_ID };

        it("soft-removes a category owned by the authenticated user", async () => {
            const category = makeCategory();
            emFindOneOrFail.mockResolvedValue(category);

            await expect(resolver.categoryDelete(makeContext(makeUser()), input)).resolves.toEqual({
                message: CATEGORY_DELETE_SUCCESS,
            });

            expect(emFindOneOrFail).toHaveBeenCalledWith(Category, {
                where: { id: CATEGORY_ID, userId: USER_ID },
            });
            expect(emSoftRemove).toHaveBeenCalledWith(category);
        });

        it("throws CATEGORY_DELETE_FAILED when soft-removing fails", async () => {
            const consoleSpy = jest.spyOn(console, "error").mockImplementation(() => undefined);
            emFindOneOrFail.mockResolvedValue(makeCategory());
            emSoftRemove.mockRejectedValue(new Error("db down"));

            await expect(resolver.categoryDelete(makeContext(makeUser()), input)).rejects.toThrow(
                CATEGORY_DELETE_FAILED,
            );
            consoleSpy.mockRestore();
        });

        it("rejects an unauthenticated request", async () => {
            await expect(resolver.categoryDelete(makeContext(), input)).rejects.toThrow(
                USER_NOT_AUTHENTICATED,
            );
            expect(emFindOneOrFail).not.toHaveBeenCalled();
        });
    });
});
