import { CategoryResolver } from "@resolvers/category/CategoryResolver";
import { MeResolver } from "@resolvers/me/MeResolver";
import { NoteResolver } from "@resolvers/note/NoteResolver";
import { TaskResolver } from "@resolvers/task/TaskResolver";
import { UserResolver } from "@resolvers/user/UserResolver";

export const resolvers = [
    MeResolver,
    UserResolver,
    CategoryResolver,
    NoteResolver,
    TaskResolver,
] as const;
