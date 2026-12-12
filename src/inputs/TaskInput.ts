import { TaskPriority } from "@utils/enums/taskPriority";
import { IsBoolean, IsEnum, IsInt, IsOptional, IsUUID, MaxLength } from "class-validator";
import { Field, InputType, Int } from "type-graphql";

@InputType()
export class TaskCreateInput {
    @Field(() => Boolean)
    @IsBoolean({ message: "IsDone is a boolean." })
    isDone: boolean = false;

    @Field(() => String)
    @MaxLength(255, { message: "Description cannot be greater than 255 characters." })
    title: string;

    @Field(() => String, { nullable: true })
    @IsOptional()
    @MaxLength(512, { message: "Description cannot be greater than 512 characters." })
    description?: string | null;

    @Field(() => TaskPriority)
    @IsEnum(TaskPriority, {
        message: "Priority must be a valid option: LOW, MEDIUM, HIGH, URGENT.",
    })
    priority: TaskPriority = TaskPriority.MEDIUM;
}

@InputType()
export class TaskUpdateInput {
    @Field(() => Boolean, { nullable: true })
    @IsOptional()
    @IsBoolean({ message: "IsDone is a boolean." })
    isDone?: boolean;

    @Field(() => String, { nullable: true })
    @IsOptional()
    @MaxLength(255, { message: "Description cannot be greater than 255 characters." })
    title?: string;

    @Field(() => String, { nullable: true })
    @IsOptional()
    @MaxLength(512, { message: "Description cannot be greater than 512 characters." })
    description?: string | null;

    @Field(() => TaskPriority, { nullable: true })
    @IsOptional()
    @IsEnum(TaskPriority, {
        message: "Priority must be a valid option: LOW, MEDIUM, HIGH, URGENT.",
    })
    priority?: TaskPriority;
}

@InputType()
export class TaskFilterInput {
    @Field(() => Int, { nullable: true })
    @IsOptional()
    @IsInt({ message: "Limit must be an integer." })
    limit?: number | null;

    @Field(() => Int, { nullable: true })
    @IsOptional()
    @IsInt({ message: "Offset must be an integer." })
    offset?: number | null;

    @Field(() => String)
    @IsOptional()
    @IsUUID("4", { message: "Id must be a valid uuid." })
    id?: string;

    @Field(() => Boolean, { nullable: true })
    @IsOptional()
    @IsBoolean({ message: "IsDone is a boolean." })
    isDone?: boolean;

    @Field(() => String, { nullable: true })
    @IsOptional()
    @MaxLength(255, { message: "Content cannot be greater than 255 characters." })
    title?: string;

    @Field(() => TaskPriority, { nullable: true })
    @IsOptional()
    @IsEnum(TaskPriority, {
        message: "Priority must be a valid option: LOW, MEDIUM, HIGH, URGENT.",
    })
    priority?: TaskPriority;
}
