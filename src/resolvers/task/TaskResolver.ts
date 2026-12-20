import {
    TASK_CATEGORIES_INVALID,
    TASK_CREATE_FAILED,
    TASK_DELETE_FAILED,
    TASK_DELETE_SUCCESS,
    TASK_LINKED_DELETE_FAILED,
    TASK_NOT_FOUND,
    TASK_QUERY_FAILED,
    TASK_UPDATE_FAILED,
} from "@config/constatns";
import { MessageDTO } from "@dtos/MessageDTO";
import { ListTaskDTO, TaskDTO, toTaskDTO } from "@dtos/TaskDTO";
import { Category } from "@entities/Category";
import { CategoryTask } from "@entities/CategoryTask";
import { Task } from "@entities/Task";
import { TaskLink } from "@entities/TaskLink";
import { IdInput } from "@inputs/IdInput";
import { TaskCreateInput, TaskFilterInput, TaskUpdateInput } from "@inputs/TaskInput";
import { GraphQLContext } from "@middlewares/context/GraphQLContext";
import { NoteContext, noteContext } from "@middlewares/context/NoteContext";
import { isLogged } from "@utils/validators/isLogged";
import { Arg, Authorized, Ctx, Mutation, Query, Resolver } from "type-graphql";
import { EntityManager, In } from "typeorm";

@Resolver()
export class TaskResolver {
    @Authorized("ADMIN", "PREMIUM")
    @Query(() => ListTaskDTO)
    async taskQuery(
        @Ctx() { user }: GraphQLContext,
        @Arg("input") input: TaskFilterInput,
    ): Promise<ListTaskDTO> {
        await isLogged(user);

        return await noteContext({ id: user!.id }, async (em) => {
            try {
                const qb = em
                    .createQueryBuilder(Task, "task")
                    .leftJoin(
                        "task_links",
                        "link",
                        "link.task_two_id = task.id AND link.user_id = :userId",
                        { userId: user!.id },
                    )
                    .leftJoinAndSelect("task.categoryTasks", "categoryTasks")
                    .leftJoinAndSelect("categoryTasks.category", "category")
                    .where("task.userId = :userId", { userId: user!.id })
                    .andWhere("link.id IS NULL");

                if (input.id) qb.andWhere("task.id = :id", { id: input.id });
                if (input.isDone !== undefined)
                    qb.andWhere("task.isDone = :isDone", { isDone: input.isDone });
                if (input.title)
                    qb.andWhere("task.title ILIKE :title", { title: `%${input.title}%` });
                if (input.priority)
                    qb.andWhere("task.priority = :priority", { priority: input.priority });
                if (input.categories?.length) {
                    qb.andWhere(
                        `EXISTS (
                            SELECT 1 FROM category_tasks ct
                            WHERE ct.task_id = task.id AND ct.user_id = :userId AND ct.category_id IN (:...categoryIds)
                        )`,
                        { categoryIds: input.categories },
                    );
                }

                const [tasks, total] = await qb
                    .orderBy("task.title", "ASC")
                    .take(input.limit ?? 20)
                    .skip(input.offset ?? 0)
                    .getManyAndCount();

                return {
                    tasks: tasks.map((task) =>
                        toTaskDTO(
                            task,
                            task.categoryTasks.map((x) => x.category),
                        ),
                    ),
                    total,
                };
            } catch (error) {
                console.error(error);

                throw new Error(TASK_QUERY_FAILED);
            }
        });
    }

    @Authorized("ADMIN", "PREMIUM")
    @Query(() => ListTaskDTO)
    async taskQueryLinked(
        @Ctx() { user }: GraphQLContext,
        @Arg("idTask") idTask: IdInput,
    ): Promise<ListTaskDTO> {
        await isLogged(user);

        return await noteContext({ id: user!.id }, async (em) => {
            try {
                const [t, total] = await em.findAndCount(TaskLink, {
                    where: {
                        userId: user!.id,
                        taskOneId: idTask.id,
                    },
                    relations: {
                        taskTwo: true,
                    },
                });

                const tasks = t.map((x) => toTaskDTO(x.taskTwo, []));

                return { tasks, total };
            } catch (error) {
                console.error(error);

                throw new Error(TASK_QUERY_FAILED);
            }
        });
    }

    @Authorized("ADMIN", "PREMIUM")
    @Mutation(() => TaskDTO)
    async taskCreate(
        @Ctx() { user }: GraphQLContext,
        @Arg("input") input: TaskCreateInput,
    ): Promise<TaskDTO> {
        await isLogged(user);

        return await noteContext({ id: user!.id }, async (em) => {
            return this.insertNewTask(input, em, user);
        });
    }

    @Authorized("ADMIN", "PREMIUM")
    @Mutation(() => TaskDTO)
    async taskCreateLinked(
        @Ctx() { user }: GraphQLContext,
        @Arg("idTask") idTask: IdInput,
        @Arg("input") input: TaskCreateInput,
    ): Promise<TaskDTO> {
        await isLogged(user);

        if (input.categories.length > 0) throw new Error(TASK_CATEGORIES_INVALID);

        return await noteContext({ id: user!.id }, async (em) => {
            const task = await em.findOne(Task, {
                where: {
                    userId: user!.id,
                    id: idTask.id,
                },
            });

            if (!task) throw new Error(TASK_NOT_FOUND);

            const newTask = await this.insertNewTask(input, em, user);

            await em.save(TaskLink, {
                userId: user!.id,
                taskOneId: task.id,
                taskTwoId: newTask.id,
            });

            return newTask;
        });
    }

    @Authorized("ADMIN", "PREMIUM", "BASIC")
    @Mutation(() => TaskDTO)
    async taskUpdate(
        @Ctx() { user }: GraphQLContext,
        @Arg("idInput") idInput: IdInput,
        @Arg("input") input: TaskUpdateInput,
    ): Promise<TaskDTO> {
        await isLogged(user);

        return await noteContext({ id: user!.id }, async (em) => {
            try {
                const task = await em.findOneOrFail(Task, {
                    where: { id: idInput.id, userId: user!.id },
                });

                if (input.isDone !== undefined) task.isDone = input.isDone;
                if (input.title !== undefined) task.title = input.title;
                if (input.description !== undefined) task.description = input.description;
                if (input.priority !== undefined) task.priority = input.priority;

                await em.save(task);

                const categories = input.categories.length
                    ? await em.find(Category, {
                          where: {
                              id: In(input.categories),
                              userId: user!.id,
                          },
                      })
                    : [];

                if (categories.length !== input.categories.length)
                    throw new Error(TASK_CATEGORIES_INVALID);

                const existing = await em.find(CategoryTask, {
                    where: {
                        taskId: task.id,
                        userId: user!.id,
                    },
                });

                const selectedCategoryIds = new Set(input.categories);
                const existingCategoryIds = new Set(existing.map((item) => item.categoryId));

                const toRemove = existing.filter(
                    (item) => !selectedCategoryIds.has(item.categoryId),
                );

                if (toRemove.length) {
                    await em.delete(
                        CategoryTask,
                        toRemove.map((item) => item.id),
                    );
                }

                const toAdd = categories.filter(
                    (category) => !existingCategoryIds.has(category.id),
                );

                if (toAdd.length) {
                    await em.save(
                        CategoryTask,
                        toAdd.map((category) => ({
                            userId: user!.id,
                            taskId: task.id,
                            categoryId: category.id,
                        })),
                    );
                }

                return toTaskDTO(task, categories);
            } catch (error) {
                console.error(error);

                if (error instanceof Error && error.message === TASK_CATEGORIES_INVALID)
                    throw error;

                throw new Error(TASK_UPDATE_FAILED);
            }
        });
    }

    @Authorized("ADMIN", "PREMIUM")
    @Mutation(() => MessageDTO)
    async taskDelete(
        @Ctx() { user }: GraphQLContext,
        @Arg("input") input: IdInput,
    ): Promise<MessageDTO> {
        await isLogged(user);

        return await noteContext({ id: user!.id }, async (em) => {
            const task = await em.findOne(Task, {
                where: {
                    userId: user!.id,
                    id: input.id,
                },
            });

            if (!task) throw new Error(TASK_NOT_FOUND);

            const taskId = task.id;

            const linked = await em.count(TaskLink, {
                where: {
                    userId: user!.id,
                    taskOneId: task.id,
                },
            });

            if (linked > 0) throw new Error(TASK_LINKED_DELETE_FAILED);

            try {
                await em.delete(CategoryTask, {
                    userId: user!.id,
                    taskId,
                });

                await em.softRemove(task);

                return { message: TASK_DELETE_SUCCESS };
            } catch (error) {
                console.error(error);

                throw new Error(TASK_DELETE_FAILED);
            }
        });
    }

    private async insertNewTask(
        input: TaskCreateInput,
        em: EntityManager,
        user?: NoteContext,
    ): Promise<TaskDTO> {
        try {
            const categories = input.categories.length
                ? await em.find(Category, {
                      where: {
                          id: In(input.categories),
                          userId: user!.id,
                      },
                  })
                : [];

            if (categories.length !== input.categories.length)
                throw new Error(TASK_CATEGORIES_INVALID);

            const task = await em.save(Task, {
                isDone: input.isDone,
                title: input.title,
                description: input.description,
                priority: input.priority,
                userId: user!.id,
            });

            if (categories.length > 0) {
                await em.save(
                    CategoryTask,
                    categories.map((category) => ({
                        userId: user!.id,
                        taskId: task.id,
                        categoryId: category.id,
                    })),
                );
            }

            return toTaskDTO(task, categories);
        } catch (error) {
            console.error(error);

            if (error instanceof Error && error.message === TASK_CATEGORIES_INVALID) throw error;

            throw new Error(TASK_CREATE_FAILED);
        }
    }
}
