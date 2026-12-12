import { env } from "@config/env";
import { compare, genSalt, hash } from "bcrypt";

export async function hashPassword(password: string): Promise<string> {
    const salt = await genSalt(env.passwd.salt);

    return await hash(password, salt);
}

export async function comparePassword(hashed: string, password: string): Promise<boolean> {
    return await compare(password, hashed);
}
