import { MeResolver } from "@resolvers/me/MeResolver";
import type { NonEmptyArray } from "type-graphql";

export const resolvers: NonEmptyArray<typeof MeResolver> = [MeResolver];
