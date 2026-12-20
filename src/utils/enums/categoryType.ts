import { registerEnumType } from "type-graphql";

export enum CategoryType {
    NOTE = "NOTE",
    TASK = "TASK",
}

registerEnumType(CategoryType, { name: "CategoryType" });
