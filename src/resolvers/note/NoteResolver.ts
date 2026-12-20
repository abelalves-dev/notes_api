import {
    NOTE_CATEGORIES_INVALID,
    NOTE_CREATE_FAILED,
    NOTE_DELETE_FAILED,
    NOTE_DELETE_SUCCESS,
    NOTE_QUERY_FAILED,
    NOTE_UPDATE_FAILED,
} from "@config/constatns";
import { MessageDTO } from "@dtos/MessageDTO";
import { ListNoteDTO, NoteDTO, toNoteDTO } from "@dtos/NoteDTO";
import { Category } from "@entities/Category";
import { CategoryNote } from "@entities/CategoryNote";
import { Note } from "@entities/Note";
import { IdInput } from "@inputs/IdInput";
import { NoteCreateInput, NoteFilterInput, NoteUpdateInput } from "@inputs/NoteInput";
import { GraphQLContext } from "@middlewares/context/GraphQLContext";
import { noteContext } from "@middlewares/context/NoteContext";
import { isLogged } from "@utils/validators/isLogged";
import { Arg, Authorized, Ctx, Mutation, Query, Resolver } from "type-graphql";
import { ILike, In } from "typeorm";

@Resolver()
export class NoteResolver {
    @Authorized("ADMIN", "PREMIUM", "BASIC")
    @Query(() => ListNoteDTO)
    async noteQuery(
        @Ctx() { user }: GraphQLContext,
        @Arg("input") input: NoteFilterInput,
    ): Promise<ListNoteDTO> {
        await isLogged(user);

        return await noteContext({ id: user!.id }, async (em) => {
            try {
                const [notes, total] = await em.findAndCount(Note, {
                    where: {
                        userId: user!.id,
                        ...(input.id && { id: input.id }),
                        ...(input.title && { title: ILike(`%${input.title}%`) }),
                        ...(input.categories?.length && {
                            categoryNotes: {
                                categoryId: In(input.categories),
                            },
                        }),
                    },
                    relations: {
                        categoryNotes: {
                            category: true,
                        },
                    },
                    take: input.limit ?? 20,
                    skip: input.offset ?? 0,
                    order: { createdAt: "DESC" },
                });

                return {
                    notes: notes.map((note) =>
                        toNoteDTO(
                            note,
                            note.categoryNotes.map((x) => x.category),
                        ),
                    ),
                    total,
                };
            } catch (error) {
                console.error(error);

                throw new Error(NOTE_QUERY_FAILED);
            }
        });
    }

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
                    title: input.title,
                    content: input.content,
                    userId: user!.id,
                });

                if (categories.length > 0) {
                    await em.save(
                        CategoryNote,
                        categories.map((category) => ({
                            userId: user!.id,
                            noteId: note.id,
                            categoryId: category.id,
                        })),
                    );
                }

                return toNoteDTO(note, categories);
            } catch (error) {
                console.error(error);

                if (error instanceof Error && error.message === NOTE_CATEGORIES_INVALID)
                    throw error;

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

                if (input.title !== undefined) note.title = input.title;
                if (input.content !== undefined) note.content = input.content;

                await em.save(note);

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

                const existing = await em.find(CategoryNote, {
                    where: {
                        noteId: note.id,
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
                        CategoryNote,
                        toRemove.map((item) => item.id),
                    );
                }

                const toAdd = categories.filter(
                    (category) => !existingCategoryIds.has(category.id),
                );

                if (toAdd.length) {
                    await em.save(
                        CategoryNote,
                        toAdd.map((category) => ({
                            userId: user!.id,
                            noteId: note.id,
                            categoryId: category.id,
                        })),
                    );
                }

                return toNoteDTO(note, categories);
            } catch (error) {
                console.error(error);

                if (error instanceof Error && error.message === NOTE_CATEGORIES_INVALID)
                    throw error;

                throw new Error(NOTE_UPDATE_FAILED);
            }
        });
    }

    @Authorized("ADMIN", "PREMIUM", "BASIC")
    @Mutation(() => MessageDTO)
    async noteDelete(
        @Ctx() { user }: GraphQLContext,
        @Arg("input") input: IdInput,
    ): Promise<MessageDTO> {
        await isLogged(user);

        return await noteContext({ id: user!.id }, async (em) => {
            try {
                const note = await em.findOneOrFail(Note, {
                    where: {
                        userId: user!.id,
                        id: input.id,
                    },
                });

                const noteId = note.id;

                await em.delete(CategoryNote, {
                    userId: user!.id,
                    noteId,
                });

                await em.softRemove(note);

                return { message: NOTE_DELETE_SUCCESS };
            } catch (error) {
                console.error(error);

                throw new Error(NOTE_DELETE_FAILED);
            }
        });
    }
}
