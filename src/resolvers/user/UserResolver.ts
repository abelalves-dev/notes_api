import {
    USER_DELETE_FAILED,
    USER_DELETE_SUCCESS,
    USER_LOGGED_OUT,
    USER_LOGIN_FAILED,
    USER_NOT_AUTHORIZED,
    USER_NOT_FOUND,
    USER_REGISTER_FAILED,
    USER_UPDATE_FAILED,
} from "@config/constatns";
import { verifyMfa } from "@config/mfa/verifyMfa";
import { MessageDTO } from "@dtos/MessageDTO";
import { toUserDTO, UserDTO } from "@dtos/UserDTO";
import { User } from "@entities/User";
import {
    UserCreateInput,
    UserForgotPassword,
    UserLoginInput,
    UserMFACode,
    UserUpdateInput,
} from "@inputs/UserInput";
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
import { Arg, Authorized, Ctx, Mutation, Resolver } from "type-graphql";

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
            throw new Error(USER_LOGIN_FAILED);

        await this.startSession(user, res);

        return toUserDTO(user);
    }

    @Authorized()
    @Mutation(() => MessageDTO)
    async userLogout(@Ctx() { req, res }: GraphQLContext): Promise<MessageDTO> {
        await revokeRefreshToken(getRefreshTokenCookie(req));

        clearTokenCookie(res);
        clearRefreshTokenCookie(res);

        return { message: USER_LOGGED_OUT };
    }

    @Mutation(() => UserDTO)
    async userForgotPassword(
        @Arg("input") input: UserForgotPassword,
        @Ctx() { res }: GraphQLContext,
    ): Promise<UserDTO> {
        const user = await User.findOne({ where: { email: input.email } });

        if (!user) throw new Error(USER_NOT_AUTHORIZED);

        const mfaFailed = this.checkingMFACode(user, input.codeMfa);

        if (mfaFailed) throw new Error(USER_NOT_AUTHORIZED);

        await this.startSession(user, res);

        return toUserDTO(user);
    }

    @Authorized()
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
    async userCreate(@Arg("input") input: UserCreateInput): Promise<UserDTO> {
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

            return toUserDTO(user);
        } catch (error) {
            console.error(error);

            throw new Error(USER_REGISTER_FAILED);
        }
    }

    @Authorized("BASIC", "PREMIUM")
    @Mutation(() => UserDTO)
    async userUpdateProfile(
        @Ctx() { user, res }: GraphQLContext,
        @Arg("input") input: UserUpdateInput,
    ): Promise<UserDTO> {
        if (!user) throw new Error(USER_NOT_AUTHORIZED);

        const update = { ...input };

        if (update.password) update.password = await hashPassword(update.password);

        try {
            return await noteContext({ id: user.id }, async (em) => {
                const entity = await em.findOneOrFail(User, { where: { id: user.id } });

                Object.assign(entity, update);

                await em.save(entity);

                this.setAccessTokenCookie(entity, res);

                return toUserDTO(entity);
            });
        } catch (error) {
            console.error(error);

            throw new Error(USER_UPDATE_FAILED);
        }
    }

    @Authorized()
    @Mutation(() => MessageDTO)
    async userDeleteProfile(@Ctx() { user, req, res }: GraphQLContext): Promise<MessageDTO> {
        if (!user) throw new Error(USER_NOT_AUTHORIZED);

        try {
            await noteContext({ id: user.id }, async (em) => {
                const entity = await em.findOneOrFail(User, { where: { id: user.id } });

                await em.softRemove(entity);
            });
        } catch (error) {
            console.error(error);

            throw new Error(USER_DELETE_FAILED);
        }

        await revokeRefreshToken(getRefreshTokenCookie(req));

        clearTokenCookie(res);
        clearRefreshTokenCookie(res);

        return { message: USER_DELETE_SUCCESS };
    }

    @Authorized()
    @Mutation()
    async verifyMFACode(
        @Ctx() { user, res: _res }: GraphQLContext,
        @Arg("input") input: UserMFACode,
    ): Promise<void> {
        if (!user) throw new Error(USER_NOT_FOUND);

        try {
            const mfaFailed = await noteContext({ id: user.id }, async (em) => {
                const data = await em.findOneOrFail(User, {
                    where: { id: user.id },
                });

                return this.checkingMFACode(data, input.codeMfa);
            });
            if (mfaFailed) throw new Error(USER_NOT_AUTHORIZED);
        } catch {
            throw new Error(USER_NOT_AUTHORIZED);
        }
    }

    private checkingMFACode(user: User, codeMfa: string): boolean {
        return (
            !user?.twoFactorEnabled ||
            !user?.twoFactorSecret ||
            !verifyMfa({ codeMfa, secret: user?.twoFactorSecret })
        );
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
