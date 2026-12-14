import { USER_LOGIN_ERROR, USER_NOT_FOUND, USER_REGISTER_ERRROR } from "@config/constatns";
import { UserDTO } from "@dtos/UserDTO";
import { User } from "@entities/User";
import { UserCreateInput, UserLoginInput } from "@inputs/UserInput";
import { type GraphQLContext } from "@middlewares/context/GraphQLContext";
import { setTokenCookie } from "@middlewares/httponly/setTokenCookie";
import { encodePayload } from "@middlewares/jwt/encodePayload";
import { UserType } from "@utils/enums/userType";
import { comparePassword, hashPassword } from "@utils/password/passwordUtils";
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

    @Mutation(() => UserDTO)
    async createUser(
        @Arg("input") input: UserCreateInput,
        @Ctx() { res }: GraphQLContext,
    ): Promise<UserDTO> {
        try {
            const hashed = await hashPassword(input.password);

            const user = await User.save({
                fullName: input.fullName,
                gender: input.gender,
                dateBirth: input.dateBirth,
                username: input.username,
                email: input.email,
                password: hashed,
                typeUser: UserType.BASIC,
            });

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
        } catch (error) {
            console.error(error);

            throw new Error(USER_REGISTER_ERRROR);
        }
    }
}
