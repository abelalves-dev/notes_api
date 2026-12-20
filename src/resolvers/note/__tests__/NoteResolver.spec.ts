import "reflect-metadata";

import {
    NOTE_CATEGORIES_INVALID,
    NOTE_CREATE_FAILED,
    NOTE_DELETE_FAILED,
    NOTE_DELETE_SUCCESS,
    NOTE_QUERY_FAILED,
    NOTE_UPDATE_FAILED,
    USER_NOT_AUTHENTICATED,
} from "@config/constatns";
import { toNoteDTO } from "@dtos/NoteDTO";
import { Category } from "@entities/Category";
import { CategoryNote } from "@entities/CategoryNote";
import { Note } from "@entities/Note";
import type { GraphQLContext } from "@middlewares/context/GraphQLContext";
import { type NoteContext } from "@middlewares/context/NoteContext";
import { NoteResolver } from "@resolvers/note/NoteResolver";
import { CategoryType } from "@utils/enums/categoryType";
import { UserType } from "@utils/enums/userType";
import type { Request, Response } from "express";
import { ILike, In } from "typeorm";

const noteContext = jest.fn();
const emFindAndCount = jest.fn();
const emFind = jest.fn();
const emFindOneOrFail = jest.fn();
const emSave = jest.fn();
const emDelete = jest.fn();
const emSoftRemove = jest.fn();

jest.mock("type-graphql", () => {
    const actual = jest.requireActual<typeof import("type-graphql")>("type-graphql");

    return {
        ...actual,
        Resolver: () => () => undefined,
        Query: () => () => undefined,
        Mutation: () => () => undefined,
        Arg: () => () => undefined,
        Ctx: () => () => undefined,
        Authorized: () => () => undefined,
    };
});

jest.mock("@middlewares/context/NoteContext", () => ({
    noteContext: (...args: unknown[]) => noteContext(...args),
}));

const USER_ID = "f47ac10b-58cc-4372-a567-0e02b2c3d479";
const NOTE_ID = "9b2f8a1e-3c4d-4e5f-8a9b-0c1d2e3f4a5b";
const CATEGORY_ID = "11111111-1111-4111-8111-111111111111";
const CATEGORY_ID_2 = "22222222-2222-4222-8222-222222222222";

function makeUser(): NoteContext {
    return {
        id: USER_ID,
        fullName: "John Doe",
        typeUser: UserType.BASIC,
    };
}

function makeCategory(overrides: Partial<Category> = {}): Category {
    return Object.assign(new Category(), {
        id: CATEGORY_ID,
        userId: USER_ID,
        name: "Work",
        description: "Work notes",
        categoryType: CategoryType.NOTE,
        createdAt: new Date("2026-01-01T00:00:00Z"),
        ...overrides,
    });
}

function makeNote(overrides: Partial<Note> = {}): Note {
    return Object.assign(new Note(), {
        id: NOTE_ID,
        userId: USER_ID,
        title: "My note",
        content: "Content",
        createdAt: new Date("2026-01-01T00:00:00Z"),
        ...overrides,
    });
}

function makeCategoryNote(overrides: Partial<CategoryNote> = {}): CategoryNote {
    return Object.assign(new CategoryNote(), {
        id: "33333333-3333-4333-8333-333333333333",
        userId: USER_ID,
        noteId: NOTE_ID,
        categoryId: CATEGORY_ID,
        ...overrides,
    });
}

function makeContext(user?: NoteContext): GraphQLContext {
    return {
        req: { headers: {} } as unknown as Request,
        res: {} as Response,
        ...(user ? { user } : {}),
    };
}

function mockEntityManager(): void {
    noteContext.mockImplementation((_context, run: (em: unknown) => unknown) =>
        Promise.resolve(
            run({
                findAndCount: emFindAndCount,
                find: emFind,
                findOneOrFail: emFindOneOrFail,
                save: emSave,
                delete: emDelete,
                softRemove: emSoftRemove,
            }),
        ),
    );
}

describe("NoteResolver", () => {
    let resolver: NoteResolver;

    beforeEach(() => {
        resolver = new NoteResolver();
        mockEntityManager();
        emFindAndCount.mockResolvedValue([[], 0]);
        emFind.mockResolvedValue([]);
        emDelete.mockResolvedValue(undefined);
        emSoftRemove.mockResolvedValue(undefined);
    });

    describe("noteQuery", () => {
        it("lists the authenticated user's notes with default pagination", async () => {
            const category = makeCategory();
            const note = makeNote({
                categoryNotes: [makeCategoryNote({ category })],
            } as Partial<Note>);
            emFindAndCount.mockResolvedValue([[note], 1]);

            await expect(resolver.noteQuery(makeContext(makeUser()), {})).resolves.toEqual({
                notes: [toNoteDTO(note, [category])],
                total: 1,
            });

            expect(noteContext).toHaveBeenCalledWith({ id: USER_ID }, expect.any(Function));
            expect(emFindAndCount).toHaveBeenCalledWith(Note, {
                where: { userId: USER_ID },
                relations: { categoryNotes: { category: true } },
                take: 20,
                skip: 0,
                order: { createdAt: "DESC" },
            });
        });

        it("applies id, title, categories and pagination filters", async () => {
            await resolver.noteQuery(makeContext(makeUser()), {
                id: NOTE_ID,
                title: "my",
                categories: [CATEGORY_ID],
                limit: 5,
                offset: 10,
            });

            expect(emFindAndCount).toHaveBeenCalledWith(Note, {
                where: {
                    userId: USER_ID,
                    id: NOTE_ID,
                    title: ILike("%my%"),
                    categoryNotes: { categoryId: In([CATEGORY_ID]) },
                },
                relations: { categoryNotes: { category: true } },
                take: 5,
                skip: 10,
                order: { createdAt: "DESC" },
            });
        });

        it("throws NOTE_QUERY_FAILED when the query fails", async () => {
            const consoleSpy = jest.spyOn(console, "error").mockImplementation(() => undefined);
            emFindAndCount.mockRejectedValue(new Error("db down"));

            await expect(resolver.noteQuery(makeContext(makeUser()), {})).rejects.toThrow(
                NOTE_QUERY_FAILED,
            );
            consoleSpy.mockRestore();
        });

        it("rejects an unauthenticated request", async () => {
            await expect(resolver.noteQuery(makeContext(), {})).rejects.toThrow(
                USER_NOT_AUTHENTICATED,
            );
            expect(noteContext).not.toHaveBeenCalled();
        });
    });

    describe("noteCreate", () => {
        const input = {
            title: "My note",
            content: "Content",
            categories: [CATEGORY_ID],
        };

        it("creates a note and its category links", async () => {
            const category = makeCategory();
            const note = makeNote();
            emFind.mockResolvedValue([category]);
            emSave.mockImplementation(async (_entity: unknown, data: unknown) => {
                if (_entity === Note) return note;
                return data;
            });

            await expect(resolver.noteCreate(makeContext(makeUser()), input)).resolves.toEqual(
                toNoteDTO(note, [category]),
            );

            expect(emFind).toHaveBeenCalledWith(Category, {
                where: { id: In([CATEGORY_ID]), userId: USER_ID },
            });
            expect(emSave).toHaveBeenCalledWith(Note, {
                title: "My note",
                content: "Content",
                userId: USER_ID,
            });
            expect(emSave).toHaveBeenCalledWith(CategoryNote, [
                { userId: USER_ID, noteId: NOTE_ID, categoryId: CATEGORY_ID },
            ]);
        });

        it("creates a note without category links when categories is empty", async () => {
            const note = makeNote();
            emSave.mockResolvedValueOnce(note);

            await expect(
                resolver.noteCreate(makeContext(makeUser()), { ...input, categories: [] }),
            ).resolves.toEqual(toNoteDTO(note, []));

            expect(emFind).not.toHaveBeenCalled();
            expect(emSave).toHaveBeenCalledTimes(1);
            expect(emSave).toHaveBeenCalledWith(Note, {
                title: "My note",
                content: "Content",
                userId: USER_ID,
            });
        });

        it("throws NOTE_CATEGORIES_INVALID when some categories are not found", async () => {
            const consoleSpy = jest.spyOn(console, "error").mockImplementation(() => undefined);
            emFind.mockResolvedValue([]);

            await expect(resolver.noteCreate(makeContext(makeUser()), input)).rejects.toThrow(
                NOTE_CATEGORIES_INVALID,
            );
            expect(emSave).not.toHaveBeenCalled();
            consoleSpy.mockRestore();
        });

        it("throws NOTE_CREATE_FAILED when saving fails", async () => {
            const consoleSpy = jest.spyOn(console, "error").mockImplementation(() => undefined);
            emFind.mockResolvedValue([makeCategory()]);
            emSave.mockRejectedValue(new Error("db down"));

            await expect(resolver.noteCreate(makeContext(makeUser()), input)).rejects.toThrow(
                NOTE_CREATE_FAILED,
            );
            consoleSpy.mockRestore();
        });

        it("rejects an unauthenticated request", async () => {
            await expect(resolver.noteCreate(makeContext(), input)).rejects.toThrow(
                USER_NOT_AUTHENTICATED,
            );
            expect(noteContext).not.toHaveBeenCalled();
        });
    });

    describe("noteUpdate", () => {
        const idInput = { id: NOTE_ID };
        const input = {
            title: "Updated",
            content: "Updated content",
            categories: [CATEGORY_ID_2],
        };

        it("updates a note and synchronizes category links", async () => {
            const existingCategory = makeCategory();
            const newCategory = makeCategory({ id: CATEGORY_ID_2, name: "Personal" });
            const note = makeNote();
            const existingLink = makeCategoryNote({ id: "link-old", categoryId: CATEGORY_ID });

            emFindOneOrFail.mockResolvedValue(note);
            emFind.mockImplementation(async (entity: unknown) => {
                if (entity === Category) return [newCategory];
                if (entity === CategoryNote) return [existingLink];
                return [];
            });
            emSave.mockImplementation(async (_entity: unknown, data?: unknown) => data ?? _entity);

            await expect(
                resolver.noteUpdate(makeContext(makeUser()), idInput, input),
            ).resolves.toEqual(
                toNoteDTO(makeNote({ title: "Updated", content: "Updated content" }), [
                    newCategory,
                ]),
            );

            expect(emFindOneOrFail).toHaveBeenCalledWith(Note, {
                where: { id: NOTE_ID, userId: USER_ID },
            });
            expect(emSave).toHaveBeenCalledWith(note);
            expect(note.title).toBe("Updated");
            expect(note.content).toBe("Updated content");
            expect(emDelete).toHaveBeenCalledWith(CategoryNote, ["link-old"]);
            expect(emSave).toHaveBeenCalledWith(CategoryNote, [
                { userId: USER_ID, noteId: NOTE_ID, categoryId: CATEGORY_ID_2 },
            ]);
            expect(existingCategory).toBeDefined();
        });

        it("keeps existing links and adds only missing ones", async () => {
            const category = makeCategory();
            const note = makeNote();
            const existingLink = makeCategoryNote({ id: "link-1", categoryId: CATEGORY_ID });

            emFindOneOrFail.mockResolvedValue(note);
            emFind.mockImplementation(async (entity: unknown) => {
                if (entity === Category) return [category];
                if (entity === CategoryNote) return [existingLink];
                return [];
            });
            emSave.mockImplementation(async (_entity: unknown, data?: unknown) => data ?? _entity);

            await resolver.noteUpdate(makeContext(makeUser()), idInput, {
                title: "My note",
                content: "Content",
                categories: [CATEGORY_ID],
            });

            expect(emDelete).not.toHaveBeenCalled();
            expect(emSave).toHaveBeenCalledTimes(1);
            expect(emSave).toHaveBeenCalledWith(note);
        });

        it("removes all links when categories is empty", async () => {
            const note = makeNote();
            const existingLink = makeCategoryNote({ id: "link-1", categoryId: CATEGORY_ID });

            emFindOneOrFail.mockResolvedValue(note);
            emFind.mockImplementation(async (entity: unknown) => {
                if (entity === CategoryNote) return [existingLink];
                return [];
            });
            emSave.mockImplementation(async (_entity: unknown, data?: unknown) => data ?? _entity);

            await expect(
                resolver.noteUpdate(makeContext(makeUser()), idInput, {
                    title: "My note",
                    content: "Content",
                    categories: [],
                }),
            ).resolves.toEqual(toNoteDTO(note, []));

            expect(emDelete).toHaveBeenCalledWith(CategoryNote, ["link-1"]);
        });

        it("throws NOTE_CATEGORIES_INVALID when categories do not belong to user", async () => {
            const consoleSpy = jest.spyOn(console, "error").mockImplementation(() => undefined);
            const note = makeNote();

            emFindOneOrFail.mockResolvedValue(note);
            emFind.mockImplementation(async (entity: unknown) => {
                if (entity === Category) return [];
                if (entity === CategoryNote) return [];
                return [];
            });

            await expect(
                resolver.noteUpdate(makeContext(makeUser()), idInput, input),
            ).rejects.toThrow(NOTE_CATEGORIES_INVALID);
            consoleSpy.mockRestore();
        });

        it("throws NOTE_UPDATE_FAILED when the note is not found", async () => {
            const consoleSpy = jest.spyOn(console, "error").mockImplementation(() => undefined);
            emFindOneOrFail.mockRejectedValue(new Error("not found"));

            await expect(
                resolver.noteUpdate(makeContext(makeUser()), idInput, input),
            ).rejects.toThrow(NOTE_UPDATE_FAILED);
            consoleSpy.mockRestore();
        });

        it("rejects an unauthenticated request", async () => {
            await expect(resolver.noteUpdate(makeContext(), idInput, input)).rejects.toThrow(
                USER_NOT_AUTHENTICATED,
            );
            expect(noteContext).not.toHaveBeenCalled();
        });
    });

    describe("noteDelete", () => {
        const input = { id: NOTE_ID };

        it("removes category links and soft-removes the note", async () => {
            const note = makeNote();
            emFindOneOrFail.mockResolvedValue(note);

            await expect(resolver.noteDelete(makeContext(makeUser()), input)).resolves.toEqual({
                message: NOTE_DELETE_SUCCESS,
            });

            expect(emFindOneOrFail).toHaveBeenCalledWith(Note, {
                where: { userId: USER_ID, id: NOTE_ID },
            });
            expect(emDelete).toHaveBeenCalledWith(CategoryNote, {
                userId: USER_ID,
                noteId: NOTE_ID,
            });
            expect(emSoftRemove).toHaveBeenCalledWith(note);
            expect(emDelete.mock.invocationCallOrder[0]).toBeLessThan(
                emSoftRemove.mock.invocationCallOrder[0],
            );
        });

        it("throws NOTE_DELETE_FAILED when the note is not found", async () => {
            const consoleSpy = jest.spyOn(console, "error").mockImplementation(() => undefined);
            emFindOneOrFail.mockRejectedValue(new Error("not found"));

            await expect(resolver.noteDelete(makeContext(makeUser()), input)).rejects.toThrow(
                NOTE_DELETE_FAILED,
            );
            consoleSpy.mockRestore();
        });

        it("rejects an unauthenticated request", async () => {
            await expect(resolver.noteDelete(makeContext(), input)).rejects.toThrow(
                USER_NOT_AUTHENTICATED,
            );
            expect(noteContext).not.toHaveBeenCalled();
        });
    });
});
