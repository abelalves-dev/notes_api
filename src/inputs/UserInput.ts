import { UserGender } from "@utils/enums/userGender";
import { UserType } from "@utils/enums/userType";
import { IsUsername, IsUsernameOrEmail } from "@utils/validators/IsEmailOrUsername";
import {
    IsDateString,
    IsEmail,
    IsEnum,
    IsInt,
    IsNumberString,
    IsOptional,
    IsUUID,
    Length,
    MaxLength,
    MinLength,
    NotContains,
} from "class-validator";
import { Field, InputType, Int } from "type-graphql";

@InputType()
export class UserCreateInput {
    @Field(() => String)
    @MaxLength(255, { message: "Full Name cannot be greater than 255 characters." })
    fullName: string;

    @Field(() => UserGender)
    @IsEnum(UserGender, { message: "Gender must be a valid option: MALE, FEMALE, OTHER." })
    gender: UserGender;

    @Field(() => Date)
    @IsDateString({ strict: true }, { message: "DateBirth must be a valid date." })
    dateBirth: Date;

    @Field(() => String)
    @MinLength(2, { message: "Useraname must be at least 2 characters." })
    @MaxLength(32, { message: "Username cannot be greater than 32 characters." })
    @IsUsername({ message: "Username must be valid." })
    username: string;

    @Field(() => String)
    @MaxLength(255, { message: "Email cannot be greater than 255 characters." })
    @IsEmail(undefined, { message: "Email must be valid." })
    email: string;

    @Field(() => String)
    @MaxLength(20, { message: "Password cannot be greater than 20 characters." })
    @NotContains(" ", { message: "Password whitespace not allowed." })
    password: string;
}

@InputType()
export class UserUpdateInput {
    @Field(() => String, { nullable: true })
    @IsOptional()
    @MaxLength(255, { message: "Full Name cannot be greater than 255 characters." })
    fullName?: string;

    @Field(() => UserGender, { nullable: true })
    @IsOptional()
    @IsEnum(UserGender, { message: "Gender must be a valid option: MALE, FEMALE, OTHER." })
    gender?: UserGender;

    @Field(() => Date, { nullable: true })
    @IsOptional()
    @IsDateString({ strict: true }, { message: "DateBirth must be a valid date." })
    dateBirth?: Date;

    @Field(() => String, { nullable: true })
    @IsOptional()
    @MinLength(2, { message: "Useraname must be at least 2 characters." })
    @MaxLength(32, { message: "Username cannot be greater than 32 characters." })
    @IsUsername({ message: "Username must be valid." })
    username?: string;

    @Field(() => String, { nullable: true })
    @IsOptional()
    @MaxLength(255, { message: "Email cannot be greater than 255 characters." })
    @IsEmail(undefined, { message: "Email must be valid." })
    email?: string;

    @Field(() => String, { nullable: true })
    @IsOptional()
    @MaxLength(20, { message: "Password cannot be greater than 20 characters." })
    @NotContains(" ", { message: "Password whitespace not allowed." })
    password?: string;
}

@InputType()
export class UserLoginInput {
    @Field(() => String)
    @MinLength(2, { message: "Useraname must be at least 2 characters." })
    @MaxLength(255, { message: "Username cannot be greater than 255 characters." })
    @IsUsernameOrEmail({ message: "Value must be a valid username or email." })
    username: string;

    @Field(() => String)
    @MaxLength(20, { message: "Password cannot be greater than 20 characters." })
    @NotContains(" ", { message: "Password whitespace not allowed." })
    password: string;

    @Field(() => String, { nullable: true })
    @IsOptional()
    @IsNumberString({ no_symbols: true }, { message: "Code MFA must be a numeric string." })
    @Length(6, 6, { message: "Code MFA has exactly 6 digits." })
    codeMfa?: string;
}

@InputType()
export class UserMfaSetupConfirmInput {
    @Field(() => String)
    @MinLength(1, { message: "Setup token is required." })
    setupToken: string;

    @Field(() => String)
    @IsNumberString({ no_symbols: true }, { message: "Code MFA must be a numeric string." })
    @Length(6, 6, { message: "Code MFA has exactly 6 digits." })
    codeMfa: string;
}

@InputType()
export class UserForgotPassword {
    @Field(() => String)
    @MaxLength(255, { message: "Email cannot be greater than 255 characters." })
    @IsEmail(undefined, { message: "Email must be valid." })
    email: string;

    @Field(() => String)
    @IsNumberString({ no_symbols: true }, { message: "Code MFA must be a numeric string." })
    @Length(6, 6, { message: "Code MFA has exactly 6 digits." })
    codeMfa: string;
}

@InputType()
export class UserAdminFilterInput {
    @Field(() => Int, { nullable: true })
    @IsOptional()
    @IsInt({ message: "Limit must be an integer." })
    limit?: number | null;

    @Field(() => Int, { nullable: true })
    @IsOptional()
    @IsInt({ message: "Offset must be an integer." })
    offset?: number | null;

    @Field(() => String)
    @IsOptional()
    @IsUUID("4", { message: "Id must be a valid uuid." })
    id?: string;

    @Field(() => String, { nullable: true })
    @IsOptional()
    @MaxLength(255, { message: "Full Name cannot be greater than 255 characters." })
    fullName?: string;

    @Field(() => UserGender, { nullable: true })
    @IsOptional()
    @IsEnum(UserGender, { message: "Gender must be a valid option: MALE, FEMALE, OTHER." })
    gender?: UserGender;

    @Field(() => String, { nullable: true })
    @IsOptional()
    @MinLength(2, { message: "Useraname must be at least 2 characters." })
    @MaxLength(32, { message: "Username cannot be greater than 32 characters." })
    @IsUsername({ message: "Username must be valid." })
    username?: string;

    @Field(() => String, { nullable: true })
    @IsOptional()
    @MaxLength(255, { message: "Email cannot be greater than 255 characters." })
    @IsEmail(undefined, { message: "Email must be valid." })
    email?: string;

    @Field(() => UserType, { nullable: true })
    @IsOptional()
    @IsEnum(UserType, { message: "UserType must be a valid option: ADMIN, BASIC, PREMIUM." })
    typeUser?: UserType;
}

@InputType()
export class UserAdminCreateInput extends UserCreateInput {
    @Field(() => UserType)
    @IsEnum(UserType, { message: "UserType must be a valid option: ADMIN, BASIC, PREMIUM." })
    typeUser: UserType;
}

@InputType()
export class UserAdminUpdateInput extends UserUpdateInput {
    @Field(() => UserType, { nullable: true })
    @IsOptional()
    @IsEnum(UserType, { message: "UserType must be a valid option: ADMIN, BASIC, PREMIUM." })
    typeUser?: UserType;
}

@InputType()
export class UserMFACode {
    @Field(() => String)
    @Length(6, 6, { message: "Code MFA must be exactly 6 characteres." })
    @IsNumberString({ no_symbols: true }, { message: "Code MFA must be an integer sequence." })
    codeMfa: string;
}
