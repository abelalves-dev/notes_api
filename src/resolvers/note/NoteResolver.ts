import { NOTE_CATEGORIES_INVALID, NOTE_CREATE_FAILED } from "@config/constatns";
import { NoteDTO, toNoteDTO } from "@dtos/NoteDTO";
import { Category } from "@entities/Category";
import { CategoryNote } from "@entities/CategoryNote";
import { Note } from "@entities/Note";
import { NoteCreateInput } from "@inputs/NoteInput";
import { GraphQLContext } from "@middlewares/context/GraphQLContext";
import { noteContext } from "@middlewares/context/NoteContext";
import { isLogged } from "@utils/validators/isLogged";
import { Arg, Authorized, Ctx, Mutation, Resolver } from "type-graphql";
import { In } from "typeorm";

@Resolver()
export class NoteResolver {
    @Authorized("ADMIN", "PREMIUM", "BASIC")
    @Mutation(() => NoteDTO)
    async noteCreate(
        @Ctx() { user }: GraphQLContext,
        @Arg("input") input: NoteCreateInput,
    ): Promise<NoteDTO> {
        await isLogged(user);

        return await noteContext({ id: user!.id }, async (em) => {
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
                    throw new Error(NOTE_CATEGORIES_INVALID);

                const note = await em.save(Note, {
                    ...input,
                    userId: user!.id,
                });

                if (categories.length > 0) {
                    categories.forEach(async (category) => {
                        await em.save(CategoryNote, {
                            userId: user!.id,
                            noteId: note.id,
                            categoryId: category.id,
                        });
                    });
                }

                return toNoteDTO(note, categories);
            } catch (error) {
                console.error(error);

                throw new Error(NOTE_CREATE_FAILED);
            }
        });
    }
}
