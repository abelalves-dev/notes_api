import { type GraphQLContext } from "@middlewares/context/GraphQLContext";
import { UserType } from "@utils/enums/userType";
import { type ResolverData } from "type-graphql";

import { authChecker } from "../authChecker";

const resolverData = (user?: GraphQLContext["user"]): ResolverData<GraphQLContext> =>
    ({ context: { user } }) as ResolverData<GraphQLContext>;

const check = async (user?: GraphQLContext["user"], roles: string[] = []): Promise<boolean> =>
    await authChecker(resolverData(user), roles);

const basicUser: GraphQLContext["user"] = {
    id: "f47ac10b-58cc-4372-a567-0e02b2c3d479",
    fullName: "John Doe",
    typeUser: UserType.BASIC,
};

describe("authChecker", () => {
    it("denies when there is no authenticated user", async () => {
        await expect(check()).resolves.toBe(false);
        await expect(check(undefined, [UserType.ADMIN])).resolves.toBe(false);
    });

    it("allows any authenticated user when no roles are required", async () => {
        await expect(check(basicUser)).resolves.toBe(true);
    });

    it("allows a user that has one of the required roles", async () => {
        await expect(check(basicUser, [UserType.ADMIN, UserType.BASIC])).resolves.toBe(true);
    });

    it("denies a user without the required role", async () => {
        await expect(check(basicUser, [UserType.ADMIN])).resolves.toBe(false);
    });
});
