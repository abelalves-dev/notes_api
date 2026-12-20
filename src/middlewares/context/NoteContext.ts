import { AppDataSource } from "@config/data-source";
import type { UserType } from "@utils/enums/userType";
import type { EntityManager } from "typeorm";

export interface NoteContext {
    id: string;
    fullName: string;
    typeUser: UserType;
}

const SET_CURRENT_USER_ID = "SELECT set_config('app.current_user_id', $1, true)";

export async function noteContext<T>(
    context: Pick<NoteContext, "id">,
    runTransation: (em: EntityManager) => Promise<T> | T,
): Promise<T> {
    return AppDataSource.transaction(async (manager) => {
        await manager.query(SET_CURRENT_USER_ID, [context.id]);

        return runTransation(manager);
    });
}
