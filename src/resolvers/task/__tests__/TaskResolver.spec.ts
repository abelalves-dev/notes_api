import "reflect-metadata";

import {
    TASK_CATEGORIES_INVALID,
    TASK_CREATE_FAILED,
    TASK_DELETE_FAILED,
    TASK_DELETE_SUCCESS,
    TASK_LINKED_DELETE_FAILED,
    TASK_NOT_FOUND,
    TASK_QUERY_FAILED,
    TASK_UPDATE_FAILED,
    USER_NOT_AUTHENTICATED,
} from "@config/constatns";
import { toTaskDTO } from "@dtos/TaskDTO";
import { Category } from "@entities/Category";
import { CategoryTask } from "@entities/CategoryTask";
import { Task } from "@entities/Task";
import { TaskLink } from "@entities/TaskLink";
import type { GraphQLContext } from "@middlewares/context/GraphQLContext";
import { type NoteContext } from "@middlewares/context/NoteContext";
import { TaskResolver } from "@resolvers/task/TaskResolver";
import { CategoryType } from "@utils/enums/categoryType";
import { TaskPriority } from "@utils/enums/taskPriority";
import { UserType } from "@utils/enums/userType";
import type { Request, Response } from "express";
import { In } from "typeorm";

const noteContext = jest.fn();
const emFindAndCount = jest.fn();
const emFind = jest.fn();
const emFindOne = jest.fn();
const emFindOneOrFail = jest.fn();
const emSave = jest.fn();
const emDelete = jest.fn();
const emSoftRemove = jest.fn();
const emCount = jest.fn();
const emGetManyAndCount = jest.fn();
const qb = {
    leftJoin: jest.fn(),
    leftJoinAndSelect: jest.fn(),
    where: jest.fn(),
    andWhere: jest.fn(),
    orderBy: jest.fn(),
    take: jest.fn(),
    skip: jest.fn(),
    getManyAndCount: emGetManyAndCount,
};
const emCreateQueryBuilder = jest.fn();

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
const TASK_ID = "9b2f8a1e-3c4d-4e5f-8a9b-0c1d2e3f4a5b";
const TASK_ID_2 = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const CATEGORY_ID = "11111111-1111-4111-8111-111111111111";
const CATEGORY_ID_2 = "22222222-2222-4222-8222-222222222222";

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

function makeTask(overrides: Partial<Task> = {}): Task {
    return Object.assign(new Task(), {
        id: TASK_ID,
        userId: USER_ID,
        isDone: false,
        title: "My task",
        description: "Content",
        priority: TaskPriority.MEDIUM,
        createdAt: new Date("2026-01-01T00:00:00Z"),
        ...overrides,
    });
}

function makeCategoryTask(overrides: Partial<CategoryTask> = {}): CategoryTask {
    return Object.assign(new CategoryTask(), {
        id: "33333333-3333-4333-8333-333333333333",
        userId: USER_ID,
        taskId: TASK_ID,
        categoryId: CATEGORY_ID,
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
                find: emFind,
                findOne: emFindOne,
                findOneOrFail: emFindOneOrFail,
                save: emSave,
                delete: emDelete,
                softRemove: emSoftRemove,
                count: emCount,
                createQueryBuilder: emCreateQueryBuilder,
            }),
        ),
    );
}

describe("TaskResolver", () => {
    let resolver: TaskResolver;

    beforeEach(() => {
        resolver = new TaskResolver();
        mockEntityManager();
        emFindAndCount.mockResolvedValue([[], 0]);
        emFind.mockResolvedValue([]);
        emFindOne.mockResolvedValue(null);
        emCount.mockResolvedValue(0);
        emDelete.mockResolvedValue(undefined);
        emSoftRemove.mockResolvedValue(undefined);
        emCreateQueryBuilder.mockReturnValue(qb);
        qb.leftJoin.mockReturnValue(qb);
        qb.leftJoinAndSelect.mockReturnValue(qb);
        qb.where.mockReturnValue(qb);
        qb.andWhere.mockReturnValue(qb);
        qb.orderBy.mockReturnValue(qb);
        qb.take.mockReturnValue(qb);
        qb.skip.mockReturnValue(qb);
        emGetManyAndCount.mockResolvedValue([[], 0]);
    });

    describe("taskQuery", () => {
        it("lists the authenticated user's tasks with default pagination", async () => {
            const category = makeCategory();
            const task = makeTask({
                categoryTasks: [makeCategoryTask({ category })],
            } as Partial<Task>);
            emGetManyAndCount.mockResolvedValue([[task], 1]);

            await expect(resolver.taskQuery(makeContext(makeUser()), {})).resolves.toEqual({
                tasks: [toTaskDTO(task, [category])],
                total: 1,
            });

            expect(noteContext).toHaveBeenCalledWith({ id: USER_ID }, expect.any(Function));
            expect(emCreateQueryBuilder).toHaveBeenCalledWith(Task, "task");
            expect(qb.leftJoin).toHaveBeenCalledWith(
                "task_links",
                "link",
                "link.task_two_id = task.id AND link.user_id = :userId",
                { userId: USER_ID },
            );
            expect(qb.leftJoinAndSelect).toHaveBeenCalledWith(
                "task.categoryTasks",
                "categoryTasks",
            );
            expect(qb.leftJoinAndSelect).toHaveBeenCalledWith("categoryTasks.category", "category");
            expect(qb.where).toHaveBeenCalledWith("task.userId = :userId", { userId: USER_ID });
            expect(qb.andWhere).toHaveBeenCalledWith("link.id IS NULL");
            expect(qb.orderBy).toHaveBeenCalledWith("task.title", "ASC");
            expect(qb.take).toHaveBeenCalledWith(20);
            expect(qb.skip).toHaveBeenCalledWith(0);
            expect(qb.getManyAndCount).toHaveBeenCalled();
        });

        it("applies filters and pagination and excludes subtasks", async () => {
            await resolver.taskQuery(makeContext(makeUser()), {
                id: TASK_ID,
                isDone: true,
                title: "my",
                priority: TaskPriority.HIGH,
                categories: [CATEGORY_ID],
                limit: 5,
                offset: 10,
            });

            expect(qb.andWhere).toHaveBeenCalledWith("task.id = :id", { id: TASK_ID });
            expect(qb.andWhere).toHaveBeenCalledWith("task.isDone = :isDone", { isDone: true });
            expect(qb.andWhere).toHaveBeenCalledWith("task.title ILIKE :title", { title: "%my%" });
            expect(qb.andWhere).toHaveBeenCalledWith("task.priority = :priority", {
                priority: TaskPriority.HIGH,
            });
            expect(qb.andWhere).toHaveBeenCalledWith(
                `EXISTS (
                            SELECT 1 FROM category_tasks ct
                            WHERE ct.task_id = task.id AND ct.user_id = :userId AND ct.category_id IN (:...categoryIds)
                        )`,
                { categoryIds: [CATEGORY_ID] },
            );
            expect(qb.take).toHaveBeenCalledWith(5);
            expect(qb.skip).toHaveBeenCalledWith(10);
        });

        it("throws TASK_QUERY_FAILED when the query fails", async () => {
            const consoleSpy = jest.spyOn(console, "error").mockImplementation(() => undefined);
            emGetManyAndCount.mockRejectedValue(new Error("db down"));

            await expect(resolver.taskQuery(makeContext(makeUser()), {})).rejects.toThrow(
                TASK_QUERY_FAILED,
            );
            consoleSpy.mockRestore();
        });

        it("rejects an unauthenticated request", async () => {
            await expect(resolver.taskQuery(makeContext(), {})).rejects.toThrow(
                USER_NOT_AUTHENTICATED,
            );
            expect(noteContext).not.toHaveBeenCalled();
        });
    });

    describe("taskQueryLinked", () => {
        it("lists tasks linked to the given task", async () => {
            const linkedTask = makeTask({
                id: TASK_ID_2,
            });
            const link = Object.assign(new TaskLink(), {
                taskTwo: linkedTask,
            });
            emFindAndCount.mockResolvedValue([[link], 1]);

            await expect(
                resolver.taskQueryLinked(makeContext(makeUser()), { id: TASK_ID }),
            ).resolves.toEqual({
                tasks: [toTaskDTO(linkedTask, [])],
                total: 1,
            });

            expect(emFindAndCount).toHaveBeenCalledWith(TaskLink, {
                where: { userId: USER_ID, taskOneId: TASK_ID },
                relations: { taskTwo: true },
            });
        });

        it("throws TASK_QUERY_FAILED when the query fails", async () => {
            const consoleSpy = jest.spyOn(console, "error").mockImplementation(() => undefined);
            emFindAndCount.mockRejectedValue(new Error("db down"));

            await expect(
                resolver.taskQueryLinked(makeContext(makeUser()), { id: TASK_ID }),
            ).rejects.toThrow(TASK_QUERY_FAILED);
            consoleSpy.mockRestore();
        });

        it("rejects an unauthenticated request", async () => {
            await expect(resolver.taskQueryLinked(makeContext(), { id: TASK_ID })).rejects.toThrow(
                USER_NOT_AUTHENTICATED,
            );
            expect(noteContext).not.toHaveBeenCalled();
        });
    });

    describe("taskCreate", () => {
        const input = {
            isDone: false,
            title: "My task",
            description: "Content",
            priority: TaskPriority.MEDIUM,
            categories: [CATEGORY_ID],
        };

        it("creates a task and its category links", async () => {
            const category = makeCategory();
            const task = makeTask();
            emFind.mockResolvedValue([category]);
            emSave.mockImplementation(async (_entity: unknown, data: unknown) => {
                if (_entity === Task) return task;
                return data;
            });

            await expect(resolver.taskCreate(makeContext(makeUser()), input)).resolves.toEqual(
                toTaskDTO(task, [category]),
            );

            expect(emFind).toHaveBeenCalledWith(Category, {
                where: { id: In([CATEGORY_ID]), userId: USER_ID },
            });
            expect(emSave).toHaveBeenCalledWith(Task, {
                isDone: false,
                title: "My task",
                description: "Content",
                priority: TaskPriority.MEDIUM,
                userId: USER_ID,
            });
            expect(emSave).toHaveBeenCalledWith(CategoryTask, [
                { userId: USER_ID, taskId: TASK_ID, categoryId: CATEGORY_ID },
            ]);
        });

        it("creates a task without category links when categories is empty", async () => {
            const task = makeTask();
            emSave.mockResolvedValueOnce(task);

            await expect(
                resolver.taskCreate(makeContext(makeUser()), { ...input, categories: [] }),
            ).resolves.toEqual(toTaskDTO(task, []));

            expect(emFind).not.toHaveBeenCalled();
            expect(emSave).toHaveBeenCalledTimes(1);
        });

        it("throws TASK_CATEGORIES_INVALID when some categories are not found", async () => {
            const consoleSpy = jest.spyOn(console, "error").mockImplementation(() => undefined);
            emFind.mockResolvedValue([]);

            await expect(resolver.taskCreate(makeContext(makeUser()), input)).rejects.toThrow(
                TASK_CATEGORIES_INVALID,
            );
            expect(emSave).not.toHaveBeenCalled();
            consoleSpy.mockRestore();
        });

        it("throws TASK_CREATE_FAILED when saving fails", async () => {
            const consoleSpy = jest.spyOn(console, "error").mockImplementation(() => undefined);
            emFind.mockResolvedValue([makeCategory()]);
            emSave.mockRejectedValue(new Error("db down"));

            await expect(resolver.taskCreate(makeContext(makeUser()), input)).rejects.toThrow(
                TASK_CREATE_FAILED,
            );
            consoleSpy.mockRestore();
        });

        it("rejects an unauthenticated request", async () => {
            await expect(resolver.taskCreate(makeContext(), input)).rejects.toThrow(
                USER_NOT_AUTHENTICATED,
            );
            expect(noteContext).not.toHaveBeenCalled();
        });
    });

    describe("taskCreateLinked", () => {
        const input = {
            isDone: false,
            title: "Child task",
            description: "Content",
            priority: TaskPriority.MEDIUM,
            categories: [] as string[],
        };

        it("creates a task linked to an existing task", async () => {
            const parentTask = makeTask();
            const newTask = makeTask({ id: TASK_ID_2, title: "Child task" });
            emFindOne.mockResolvedValue(parentTask);
            emSave.mockImplementation(async (entity: unknown, data: unknown) => {
                if (entity === Task) return newTask;
                return data;
            });

            await expect(
                resolver.taskCreateLinked(makeContext(makeUser()), { id: TASK_ID }, input),
            ).resolves.toEqual(toTaskDTO(newTask, []));

            expect(emFindOne).toHaveBeenCalledWith(Task, {
                where: { userId: USER_ID, id: TASK_ID },
            });
            expect(emSave).toHaveBeenCalledWith(TaskLink, {
                userId: USER_ID,
                taskOneId: TASK_ID,
                taskTwoId: TASK_ID_2,
            });
        });

        it("throws TASK_CATEGORIES_INVALID when categories are provided", async () => {
            await expect(
                resolver.taskCreateLinked(
                    makeContext(makeUser()),
                    { id: TASK_ID },
                    {
                        ...input,
                        categories: [CATEGORY_ID],
                    },
                ),
            ).rejects.toThrow(TASK_CATEGORIES_INVALID);
            expect(noteContext).not.toHaveBeenCalled();
        });

        it("throws TASK_NOT_FOUND when the parent task does not exist", async () => {
            emFindOne.mockResolvedValue(null);

            await expect(
                resolver.taskCreateLinked(makeContext(makeUser()), { id: TASK_ID }, input),
            ).rejects.toThrow(TASK_NOT_FOUND);
            expect(emSave).not.toHaveBeenCalled();
        });

        it("rejects an unauthenticated request", async () => {
            await expect(
                resolver.taskCreateLinked(makeContext(), { id: TASK_ID }, input),
            ).rejects.toThrow(USER_NOT_AUTHENTICATED);
            expect(noteContext).not.toHaveBeenCalled();
        });
    });

    describe("taskUpdate", () => {
        const idInput = { id: TASK_ID };
        const input = {
            isDone: true,
            title: "Updated",
            description: "Updated content",
            priority: TaskPriority.HIGH,
            categories: [CATEGORY_ID_2],
        };

        it("updates a task and synchronizes category links", async () => {
            const newCategory = makeCategory({ id: CATEGORY_ID_2, name: "Personal" });
            const task = makeTask();
            const existingLink = makeCategoryTask({ id: "link-old", categoryId: CATEGORY_ID });

            emFindOneOrFail.mockResolvedValue(task);
            emFind.mockImplementation(async (entity: unknown) => {
                if (entity === Category) return [newCategory];
                if (entity === CategoryTask) return [existingLink];
                return [];
            });
            emSave.mockImplementation(async (_entity: unknown, data?: unknown) => data ?? _entity);

            await expect(
                resolver.taskUpdate(makeContext(makeUser()), idInput, input),
            ).resolves.toEqual(
                toTaskDTO(
                    makeTask({
                        isDone: true,
                        title: "Updated",
                        description: "Updated content",
                        priority: TaskPriority.HIGH,
                    }),
                    [newCategory],
                ),
            );

            expect(emFindOneOrFail).toHaveBeenCalledWith(Task, {
                where: { id: TASK_ID, userId: USER_ID },
            });
            expect(emSave).toHaveBeenCalledWith(task);
            expect(task.isDone).toBe(true);
            expect(task.title).toBe("Updated");
            expect(task.description).toBe("Updated content");
            expect(task.priority).toBe(TaskPriority.HIGH);
            expect(emDelete).toHaveBeenCalledWith(CategoryTask, ["link-old"]);
            expect(emSave).toHaveBeenCalledWith(CategoryTask, [
                { userId: USER_ID, taskId: TASK_ID, categoryId: CATEGORY_ID_2 },
            ]);
        });

        it("keeps existing links and adds only missing ones", async () => {
            const category = makeCategory();
            const task = makeTask();
            const existingLink = makeCategoryTask({ id: "link-1", categoryId: CATEGORY_ID });

            emFindOneOrFail.mockResolvedValue(task);
            emFind.mockImplementation(async (entity: unknown) => {
                if (entity === Category) return [category];
                if (entity === CategoryTask) return [existingLink];
                return [];
            });
            emSave.mockImplementation(async (_entity: unknown, data?: unknown) => data ?? _entity);

            await resolver.taskUpdate(makeContext(makeUser()), idInput, {
                ...input,
                title: "My task",
                description: "Content",
                isDone: false,
                priority: TaskPriority.MEDIUM,
                categories: [CATEGORY_ID],
            });

            expect(emDelete).not.toHaveBeenCalled();
            expect(emSave).toHaveBeenCalledTimes(1);
            expect(emSave).toHaveBeenCalledWith(task);
        });

        it("removes all links when categories is empty", async () => {
            const task = makeTask();
            const existingLink = makeCategoryTask({ id: "link-1", categoryId: CATEGORY_ID });

            emFindOneOrFail.mockResolvedValue(task);
            emFind.mockImplementation(async (entity: unknown) => {
                if (entity === CategoryTask) return [existingLink];
                return [];
            });
            emSave.mockImplementation(async (_entity: unknown, data?: unknown) => data ?? _entity);

            await expect(
                resolver.taskUpdate(makeContext(makeUser()), idInput, {
                    ...input,
                    categories: [],
                }),
            ).resolves.toEqual(
                toTaskDTO(
                    makeTask({
                        isDone: true,
                        title: "Updated",
                        description: "Updated content",
                        priority: TaskPriority.HIGH,
                    }),
                    [],
                ),
            );

            expect(emDelete).toHaveBeenCalledWith(CategoryTask, ["link-1"]);
        });

        it("throws TASK_CATEGORIES_INVALID when categories do not belong to user", async () => {
            const consoleSpy = jest.spyOn(console, "error").mockImplementation(() => undefined);
            emFindOneOrFail.mockResolvedValue(makeTask());
            emFind.mockImplementation(async (entity: unknown) => {
                if (entity === Category) return [];
                if (entity === CategoryTask) return [];
                return [];
            });

            await expect(
                resolver.taskUpdate(makeContext(makeUser()), idInput, input),
            ).rejects.toThrow(TASK_CATEGORIES_INVALID);
            consoleSpy.mockRestore();
        });

        it("throws TASK_UPDATE_FAILED when the task is not found", async () => {
            const consoleSpy = jest.spyOn(console, "error").mockImplementation(() => undefined);
            emFindOneOrFail.mockRejectedValue(new Error("not found"));

            await expect(
                resolver.taskUpdate(makeContext(makeUser()), idInput, input),
            ).rejects.toThrow(TASK_UPDATE_FAILED);
            consoleSpy.mockRestore();
        });

        it("rejects an unauthenticated request", async () => {
            await expect(resolver.taskUpdate(makeContext(), idInput, input)).rejects.toThrow(
                USER_NOT_AUTHENTICATED,
            );
            expect(noteContext).not.toHaveBeenCalled();
        });
    });

    describe("taskDelete", () => {
        const input = { id: TASK_ID };

        it("removes category links and soft-removes the task", async () => {
            const task = makeTask();
            emFindOne.mockResolvedValue(task);
            emCount.mockResolvedValue(0);

            await expect(resolver.taskDelete(makeContext(makeUser()), input)).resolves.toEqual({
                message: TASK_DELETE_SUCCESS,
            });

            expect(emFindOne).toHaveBeenCalledWith(Task, {
                where: { userId: USER_ID, id: TASK_ID },
            });
            expect(emCount).toHaveBeenCalledWith(TaskLink, {
                where: { userId: USER_ID, taskOneId: TASK_ID },
            });
            expect(emDelete).toHaveBeenCalledWith(CategoryTask, {
                userId: USER_ID,
                taskId: TASK_ID,
            });
            expect(emSoftRemove).toHaveBeenCalledWith(task);
            expect(emDelete.mock.invocationCallOrder[0]).toBeLessThan(
                emSoftRemove.mock.invocationCallOrder[0],
            );
        });

        it("throws TASK_NOT_FOUND when the task does not exist", async () => {
            emFindOne.mockResolvedValue(null);

            await expect(resolver.taskDelete(makeContext(makeUser()), input)).rejects.toThrow(
                TASK_NOT_FOUND,
            );
            expect(emCount).not.toHaveBeenCalled();
        });

        it("throws TASK_LINKED_DELETE_FAILED when task has linked subtasks", async () => {
            emFindOne.mockResolvedValue(makeTask());
            emCount.mockResolvedValue(2);

            await expect(resolver.taskDelete(makeContext(makeUser()), input)).rejects.toThrow(
                TASK_LINKED_DELETE_FAILED,
            );
            expect(emDelete).not.toHaveBeenCalled();
            expect(emSoftRemove).not.toHaveBeenCalled();
        });

        it("throws TASK_DELETE_FAILED when deletion fails", async () => {
            const consoleSpy = jest.spyOn(console, "error").mockImplementation(() => undefined);
            emFindOne.mockResolvedValue(makeTask());
            emCount.mockResolvedValue(0);
            emDelete.mockRejectedValue(new Error("db down"));

            await expect(resolver.taskDelete(makeContext(makeUser()), input)).rejects.toThrow(
                TASK_DELETE_FAILED,
            );
            consoleSpy.mockRestore();
        });

        it("rejects an unauthenticated request", async () => {
            await expect(resolver.taskDelete(makeContext(), input)).rejects.toThrow(
                USER_NOT_AUTHENTICATED,
            );
            expect(noteContext).not.toHaveBeenCalled();
        });
    });
});
