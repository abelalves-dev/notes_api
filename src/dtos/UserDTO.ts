import { type User } from "@entities/User";
import { UserGender } from "@utils/enums/userGender";
import { UserType } from "@utils/enums/userType";
import { Field, ObjectType } from "type-graphql";

@ObjectType()
export class UserDTO {
    @Field(() => String)
    fullName: string;

    @Field(() => UserGender)
    gender: UserGender;

    @Field(() => String)
    dateBirth: string;

    @Field(() => String)
    username: string;

    @Field(() => String)
    email: string;

    @Field(() => UserType)
    typeUser: UserType;
}

export function toUserDTO(user: User): UserDTO {
    return {
        fullName: user.fullName,
        gender: user.gender,
        dateBirth: user.dateBirth.toDateString(),
        username: user.username,
        email: user.email,
        typeUser: user.typeUser,
    };
}
