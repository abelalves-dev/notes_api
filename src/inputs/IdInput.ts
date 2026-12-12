import { IsUUID } from "class-validator";
import { Field, InputType } from "type-graphql";

@InputType()
export class IdInput {
    @Field(() => String)
    @IsUUID("4", { message: "Id must be a valid uuid." })
    id: string;
}
