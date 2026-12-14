import { registerEnumType } from "type-graphql";

export enum UserType {
    ADMIN = "ADMIN",
    PREIMIUM = "PREMIUM",
    BASIC = "BASIC",
}

registerEnumType(UserType, { name: "UserType" });
