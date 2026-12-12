import type { ExpressContextFunctionArgument } from "@as-integrations/express5";
import { type GraphQLContext } from "@middlewares/context/GraphQLContext";
import { type NoteContext } from "@middlewares/context/NoteContext";
import { getTokenCookie } from "@middlewares/httponly/getTokenCookie";
import { decodeToken } from "@middlewares/jwt/decodeToken";

function decodeUser(token?: string): NoteContext | undefined {
    if (!token) return undefined;

    try {
        return decodeToken(token);
    } catch {
        return undefined;
    }
}

export async function buildContext({
    req,
    res,
}: ExpressContextFunctionArgument): Promise<GraphQLContext> {
    return {
        req,
        res,
        user: decodeUser(getTokenCookie(req)),
    };
}
