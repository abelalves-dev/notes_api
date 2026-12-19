import { Category } from "@entities/Category";
import { Note } from "@entities/Note";
import { Field, Int, ObjectType } from "type-graphql";

@ObjectType()
class NoteCategory {
    @Field(() => String)
    id: string;

    @Field(() => String)
    name: string;
}

@ObjectType()
export class NoteDTO {
    @Field(() => String)
    id: string;

    @Field(() => String)
    title: string;

    @Field(() => String)
    content?: string | null;

    @Field(() => [NoteCategory])
    categories: NoteCategory[];

    @Field(() => String)
    createdAt: string;
}

@ObjectType()
export class ListNoteDTO {
    @Field(() => [NoteDTO])
    notes: NoteDTO[];

    @Field(() => Int)
    total: number;
}

export function toNoteDTO(note: Note, categories: Category[]): NoteDTO {
    return {
        id: note.id,
        title: note.title,
        content: note.content,
        categories: categories.map((c) => {
            return { id: c.id, name: c.name };
        }),
        createdAt: note.createdAt.toISOString(),
    };
}
