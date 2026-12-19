import { USER_NOT_AUTHENTICATED } from "@config/constatns";
import { NoteContext } from "@middlewares/context/NoteContext";

export async function isLogged(user?: NoteContext): Promise<void> {
    return new Promise(() => {
        if (!user) throw new Error(USER_NOT_AUTHENTICATED);
    });
}
