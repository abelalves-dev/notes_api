import { Field, ObjectType } from "type-graphql";

@ObjectType()
export class MessageDTO {
    @Field(() => String)
    message: string;
}
