import { CATEGORY_INVALID } from "@config/constatns";
import { ArrayUnique, IsInt, IsOptional, IsUUID, MaxLength } from "class-validator";
import { Field, InputType, Int } from "type-graphql";

@InputType()
export class NoteCreateInput {
    @Field(() => String)
    @MaxLength(255, { message: "Content cannot be greater than 255 characters." })
    title: string;

    @Field(() => String, { nullable: true })
    @IsOptional()
    @MaxLength(5000, { message: "Content cannot be greater than 5000 characters." })
    content?: string | null;

    @Field(() => [String])
    @ArrayUnique({ message: "Category must be unique." })
    @IsUUID("4", { each: true, message: CATEGORY_INVALID })
    categories: string[];
}

@InputType()
export class NoteUpdateInput {
    @Field(() => String, { nullable: true })
    @IsOptional()
    @MaxLength(255, { message: "Content cannot be greater than 255 characters." })
    title?: string;

    @Field(() => String, { nullable: true })
    @IsOptional()
    @MaxLength(5000, { message: "Content cannot be greater than 5000 characters." })
    content?: string | null;

    @Field(() => [String], { nullable: true })
    @IsOptional()
    @ArrayUnique({ message: "Category must be unique." })
    @IsUUID("4", { each: true, message: CATEGORY_INVALID })
    categories?: string[];
}

@InputType()
export class NoteFilterInput {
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
    @MaxLength(255, { message: "Content cannot be greater than 255 characters." })
    title?: string;

    @Field(() => [String], { nullable: true })
    @IsOptional()
    @ArrayUnique({ message: "Category must be unique." })
    @IsUUID("4", { each: true, message: CATEGORY_INVALID })
    categories?: string[];
}
