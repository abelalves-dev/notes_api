import { USER_NOT_AUTHENTICATED } from "@config/constatns";
import { type NoteContext } from "@middlewares/context/NoteContext";

export async function isLogged(user?: NoteContext): Promise<void> {
    if (!user) throw new Error(USER_NOT_AUTHENTICATED);
}
