import { USER_NOT_AUTHORIZED } from "@config/constatns";
import { env } from "@config/env";
import { NoteContext } from "@middlewares/context/NoteContext";
import { UserType } from "@utils/enums/userType";
import { isUUID } from "class-validator";
import { type JwtPayload, verify } from "jsonwebtoken";

const userTypes: string[] = Object.values(UserType);

function toNoteContext(payload: string | JwtPayload): NoteContext | null {
    if (typeof payload === "string") return null;

    const claims: Record<string, unknown> = payload;
    const { id, fullName, typeUser } = claims;

    if (typeof id !== "string" || id.length === 0) return null;
    if (!isUUID(id, "4")) return null;
    if (typeof fullName !== "string" || fullName.length === 0) return null;
    if (typeof typeUser !== "string" || !userTypes.includes(typeUser)) return null;

    return { id, fullName, typeUser: typeUser as UserType };
}

export function decodeToken(token?: string): NoteContext {
    if (!token) throw new Error(USER_NOT_AUTHORIZED);

    try {
        const payload = verify(token, env.jwt.secret);

        const context = toNoteContext(payload);

        if (!context) throw new Error(USER_NOT_AUTHORIZED);

        return context;
    } catch {
        throw new Error(USER_NOT_AUTHORIZED);
    }
}
