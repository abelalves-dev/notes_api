import { IsUUID } from "class-validator";
import { Field, InputType } from "type-graphql";

@InputType()
export class TaskLinkInput {
    @Field(() => String)
    @IsUUID("4", { message: "TaskOneId must be a valid uuid." })
    taskOneId: string;

    @Field(() => String)
    @IsUUID("4", { message: "TaskTwoId must be a valid uuid." })
    taskTwoId: string;
}
