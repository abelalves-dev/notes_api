import { NOTE_CATEGORIES_INVALID, NOTE_CREATE_FAILED, NOTE_UPDATE_FAILED } from "@config/constatns";
import { NoteDTO, toNoteDTO } from "@dtos/NoteDTO";
import { Category } from "@entities/Category";
import { CategoryNote } from "@entities/CategoryNote";
import { Note } from "@entities/Note";
import { IdInput } from "@inputs/IdInput";
import { NoteCreateInput, NoteUpdateInput } from "@inputs/NoteInput";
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

    @Authorized("ADMIN", "PREMIUM", "BASIC")
    @Mutation(() => NoteDTO)
    async noteUpdate(
        @Ctx() { user }: GraphQLContext,
        @Arg("idInput") idInput: IdInput,
        @Arg("input") input: NoteUpdateInput,
    ): Promise<NoteDTO> {
        await isLogged(user);

        return await noteContext({ id: user!.id }, async (em) => {
            try {
                const note = await em.findOneOrFail(Note, {
                    where: { id: idInput.id, userId: user!.id },
                });

                if (input.title) note.title = input.title;
                if (input.content || input.content === null) note.content = input.content;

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

                const noteCategory = await em.find(CategoryNote, {
                    where: {
                        noteId: note.id,
                        userId: user!.id,
                    },
                });

                const ids: string[] = [];

                noteCategory.forEach(async (category) => {
                    if (!input.categories.includes(category.id))
                        await em.delete(CategoryNote, {
                            where: { id: category.id, userId: user!.id },
                        });
                    else ids.push(category.categoryId);
                });

                categories.forEach(async (cat) => {
                    if (!ids.includes(cat.id)) {
                        await em.save(CategoryNote, {
                            userId: user!.id,
                            noteId: note.id,
                            categoryId: cat.id,
                        });
                    }
                });

                return toNoteDTO(note, categories);
            } catch (error) {
                console.error(error);

                throw new Error(NOTE_UPDATE_FAILED);
            }
        });
    }
}
