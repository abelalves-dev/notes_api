import { env } from "@config/env";
import { NoteContext } from "@middlewares/context/NoteContext";
import { sign } from "jsonwebtoken";

export function encodePayload(payload: NoteContext): string {
    return sign(payload, env.jwt.secret, { expiresIn: env.jwt.expiresIn });
}
