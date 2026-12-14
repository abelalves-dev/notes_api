import {
    USER_LOGGED_OUT,
    USER_LOGIN_ERROR,
    USER_NOT_FOUND,
    USER_REGISTER_ERRROR,
} from "@config/constatns";
import { MessageDTO } from "@dtos/MessageDTO";
import { toUserDTO, UserDTO } from "@dtos/UserDTO";
import { User } from "@entities/User";
import { UserCreateInput, UserLoginInput } from "@inputs/UserInput";
import { type GraphQLContext } from "@middlewares/context/GraphQLContext";
import { noteContext } from "@middlewares/context/NoteContext";
import { clearRefreshTokenCookie } from "@middlewares/httponly/clearRefreshTokenCookie";
import { clearTokenCookie } from "@middlewares/httponly/clearTokenCookie";
import { getRefreshTokenCookie } from "@middlewares/httponly/getRefreshTokenCookie";
import { setRefreshTokenCookie } from "@middlewares/httponly/setRefreshTokenCookie";
import { setTokenCookie } from "@middlewares/httponly/setTokenCookie";
import { encodePayload } from "@middlewares/jwt/encodePayload";
import {
    issueRefreshToken,
    revokeRefreshToken,
    rotateRefreshToken,
} from "@repositories/RefreshTokenRepository";
import { UserType } from "@utils/enums/userType";
import { comparePassword, hashPassword } from "@utils/password/passwordUtils";
import type { Response } from "express";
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

        await this.startSession(user, res);

        return toUserDTO(user);
    }

    @Mutation(() => MessageDTO)
    async userLogout(@Ctx() { req, res }: GraphQLContext): Promise<MessageDTO> {
        await revokeRefreshToken(getRefreshTokenCookie(req));

        clearTokenCookie(res);
        clearRefreshTokenCookie(res);

        return { message: USER_LOGGED_OUT };
    }

    @Mutation(() => UserDTO)
    async refreshToken(@Ctx() { req, res }: GraphQLContext): Promise<UserDTO> {
        const { userId, refreshToken } = await rotateRefreshToken(getRefreshTokenCookie(req));

        const user = await noteContext({ id: userId }, (manager) =>
            manager.getRepository(User).findOneBy({ id: userId }),
        );

        if (!user) throw new Error(USER_NOT_FOUND);

        this.setAccessTokenCookie(user, res);
        setRefreshTokenCookie(res, refreshToken);

        return toUserDTO(user);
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

            await this.startSession(user, res);

            return toUserDTO(user);
        } catch (error) {
            console.error(error);

            throw new Error(USER_REGISTER_ERRROR);
        }
    }

    private setAccessTokenCookie(user: User, res: Response): void {
        const token = encodePayload({
            id: user.id,
            fullName: user.fullName,
            typeUser: user.typeUser,
        });

        setTokenCookie(res, token);
    }

    private async startSession(user: User, res: Response): Promise<void> {
        this.setAccessTokenCookie(user, res);

        setRefreshTokenCookie(res, await issueRefreshToken({ id: user.id }));
    }
}
