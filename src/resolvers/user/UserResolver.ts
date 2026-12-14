import { USER_LOGIN_ERROR, USER_NOT_FOUND } from "@config/constatns";
import { UserDTO } from "@dtos/UserDTO";
import { User } from "@entities/User";
import { UserLoginInput } from "@inputs/UserInput";
import { type GraphQLContext } from "@middlewares/context/GraphQLContext";
import { setTokenCookie } from "@middlewares/httponly/setTokenCookie";
import { encodePayload } from "@middlewares/jwt/encodePayload";
import { comparePassword } from "@utils/password/passwordUtils";
import { Arg, Ctx, Mutation, Resolver } from "type-graphql";

@Resolver()
export class UserResolver {
    @Mutation(() => UserDTO)
    async userLogin(
        @Arg("input") input: UserLoginInput,
        @Ctx() { res }: GraphQLContext,
    ): Promise<UserDTO> {
        const user = await User.findOne({
            where: [{ username: input.username }, { email: input.username }],
        });

        if (!user) throw new Error(USER_NOT_FOUND);

        if (!(await comparePassword(user.password, input.password)))
            throw new Error(USER_LOGIN_ERROR);

        const token = encodePayload({
            id: user.id,
            fullName: user.fullName,
            typeUser: user.typeUser,
        });

        setTokenCookie(res, token);

        return {
            fullName: user.fullName,
            gender: user.gender,
            dateBirth: user.dateBirth.toDateString(),
            username: user.username,
            email: user.email,
            typeUser: user.typeUser,
        };
    }
}
