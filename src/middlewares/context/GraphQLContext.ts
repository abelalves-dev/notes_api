import type { Request, Response } from "express";

import { type NoteContext } from "./NoteContext";

export interface GraphQLContext {
    req: Request;
    res: Response;
    user?: NoteContext;
}
