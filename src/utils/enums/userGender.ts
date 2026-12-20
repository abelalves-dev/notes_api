import { registerEnumType } from "type-graphql";

export enum UserGender {
    MALE = "MALE",
    FEMALE = "FEMALE",
    OTHER = "OTHER",
}

registerEnumType(UserGender, { name: "UserGender" });
