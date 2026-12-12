import { IsUUID } from "class-validator";
import { Field, InputType } from "type-graphql";

@InputType()
export class CategoryNoteInput {
    @Field(() => String)
    @IsUUID("4", { message: "CategoryId must be a valid uuid." })
    categoryId: string;

    @Field(() => String)
    @IsUUID("4", { message: "NoteId must be a valid uuid." })
    noteId: string;
}
