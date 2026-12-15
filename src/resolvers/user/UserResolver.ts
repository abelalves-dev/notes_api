import {
    USER_DELETE_FAILED,
    USER_DELETE_SUCCESS,
    USER_LOGGED_OUT,
    USER_LOGIN_FAILED,
    USER_MFA_ENABLED,
    USER_NOT_AUTHORIZED,
    USER_NOT_FOUND,
    USER_REGISTER_FAILED,
    USER_UPDATE_FAILED,
} from "@config/constatns";
import { generateMfa, MFA_ISSUER } from "@config/mfa/generateMfa";
import { generateQRCode } from "@config/mfa/generateQRCode";
import { verifyMfa } from "@config/mfa/verifyMfa";
import { LoginResult } from "@dtos/LoginResult";
import { MessageDTO } from "@dtos/MessageDTO";
import { toUserDTO, UserDTO } from "@dtos/UserDTO";
import { User } from "@entities/User";
import {
    UserCreateInput,
    UserForgotPassword,
    UserLoginInput,
    UserMfaSetupConfirmInput,
    UserUpdateInput,
} from "@inputs/UserInput";
import { type GraphQLContext } from "@middlewares/context/GraphQLContext";
import { noteContext } from "@middlewares/context/NoteContext";
import { clearRefreshTokenCookie } from "@middlewares/httponly/clearRefreshTokenCookie";
import { clearTokenCookie } from "@middlewares/httponly/clearTokenCookie";
import { getRefreshTokenCookie } from "@middlewares/httponly/getRefreshTokenCookie";
import { setRefreshTokenCookie } from "@middlewares/httponly/setRefreshTokenCookie";
import { setTokenCookie } from "@middlewares/httponly/setTokenCookie";
import { decodeMfaSetupToken } from "@middlewares/jwt/decodeMfaSetupToken";
import { encodeMfaSetupToken } from "@middlewares/jwt/encodeMfaSetupToken";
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
    @Mutation(() => LoginResult)
    async userLogin(
        @Arg("input") input: UserLoginInput,
        @Ctx() { res }: GraphQLContext,
    ): Promise<LoginResult> {
        const user = await User.findOne({
            where: [{ username: input.username }, { email: input.username }],
        });

        if (!user) throw new Error(USER_NOT_FOUND);

        if (!(await comparePassword(user.password, input.password)))
            throw new Error(USER_LOGIN_FAILED);

        if (user.twoFactorEnabled) {
            if (!input.codeMfa || this.isMfaCodeInvalid(user, input.codeMfa))
                throw new Error(USER_NOT_AUTHORIZED);

            await this.startSession(user, res);

            return { user: toUserDTO(user) };
        }

        return this.createMfaSetup(user);
    }

    @Mutation(() => MessageDTO)
    async userConfirmMfaSetup(@Arg("input") input: UserMfaSetupConfirmInput): Promise<MessageDTO> {
        try {
            const userId = decodeMfaSetupToken(input.setupToken);

            await noteContext({ id: userId }, async (em) => {
                const user = await em.findOneOrFail(User, { where: { id: userId } });

                if (user.twoFactorEnabled || this.isMfaCodeInvalid(user, input.codeMfa)) {
                    throw new Error(USER_NOT_AUTHORIZED);
                }

                user.twoFactorEnabled = true;
                user.twoFactorSecret = user.twoFactorSecret?.replace(/\s+/g, "") ?? null;

                await em.save(user);
            });
        } catch {
            throw new Error(USER_NOT_AUTHORIZED);
        }

        return { message: USER_MFA_ENABLED };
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

        if (!user?.twoFactorEnabled || this.isMfaCodeInvalid(user, input.codeMfa))
            throw new Error(USER_NOT_AUTHORIZED);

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

    private async createMfaSetup(user: User): Promise<LoginResult> {
        const pendingSecret = user.twoFactorSecret?.replace(/\s+/g, "") || undefined;
        const mfa = generateMfa(user.email, MFA_ISSUER, pendingSecret);

        await noteContext({ id: user.id }, async (em) => {
            const entity = await em.findOneOrFail(User, { where: { id: user.id } });

            entity.twoFactorSecret = mfa.secret;
            entity.twoFactorEnabled = false;

            await em.save(entity);
        });

        const qrCode = await generateQRCode(mfa.uri);

        return {
            mfaSetup: {
                qrCode,
                secret: mfa.secret,
                setupToken: encodeMfaSetupToken({ id: user.id }),
            },
        };
    }

    private isMfaCodeInvalid(user: User, codeMfa?: string): boolean {
        if (!user.twoFactorSecret || !codeMfa) return true;

        return !verifyMfa({ codeMfa, secret: user.twoFactorSecret });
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
