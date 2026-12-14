import { MeResolver } from "@resolvers/me/MeResolver";
import { UserResolver } from "@resolvers/user/UserResolver";

export const resolvers = [MeResolver, UserResolver] as const;
