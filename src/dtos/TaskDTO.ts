import { Category } from "@entities/Category";
import { Task } from "@entities/Task";
import { TaskPriority } from "@utils/enums/taskPriority";
import { Field, Int, ObjectType } from "type-graphql";

@ObjectType()
class TaskCategory {
    @Field(() => String)
    id: string;

    @Field(() => String)
    name: string;
}

@ObjectType()
export class TaskDTO {
    @Field(() => String)
    id: string;

    @Field(() => Boolean)
    isDone: boolean;

    @Field(() => String)
    title: string;

    @Field(() => String, { nullable: true })
    description?: string | null;

    @Field(() => [TaskCategory])
    categories: TaskCategory[];

    @Field(() => TaskPriority)
    priority: TaskPriority;

    @Field(() => String)
    createdAt: string;
}

@ObjectType()
export class ListTaskDTO {
    @Field(() => [TaskDTO])
    tasks: TaskDTO[];

    @Field(() => Int)
    total: number;
}

export function toTaskDTO(task: Task, categories: Category[]): TaskDTO {
    return {
        id: task.id,
        isDone: task.isDone,
        title: task.title,
        description: task.description,
        priority: task.priority,
        categories: categories.map((c) => {
            return { id: c.id, name: c.name };
        }),
        createdAt: task.createdAt.toISOString(),
    };
}
