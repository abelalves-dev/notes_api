import { type GraphQLContext } from "@middlewares/context/GraphQLContext";
import { type ResolverData } from "type-graphql";

/**
 * Fail-closed: without an authenticated user every @Authorized field is denied.
 * Roles are matched against UserType (e.g. @Authorized("ADMIN")).
 */
export const authChecker = (
    { context }: ResolverData<GraphQLContext>,
    roles: string[],
): boolean => {
    const user = context.user;

    if (!user) return false;

    return roles.length === 0 || roles.includes(user.typeUser);
};
