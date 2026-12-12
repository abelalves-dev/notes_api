import { CategoryType } from "@utils/enums/categoryType";
import { IsEnum, IsInt, IsOptional, IsUUID, MaxLength } from "class-validator";
import { Field, InputType, Int } from "type-graphql";

@InputType()
export class CategoryCreateInput {
    @Field(() => String)
    @MaxLength(100, { message: "Name cannot be greater than 100 characters." })
    name: string;

    @Field(() => String, { nullable: true })
    @IsOptional()
    @MaxLength(255, { message: "Name cannot be greater than 255 characters." })
    description?: string | null;

    @Field(() => CategoryType)
    @IsEnum(CategoryType, { message: "CategoryType must be a valid option: NOTE, TASK." })
    categoryType: CategoryType;
}

@InputType()
export class CategoryUpdateInput {
    @Field(() => String, { nullable: true })
    @IsOptional()
    @MaxLength(100, { message: "Name cannot be greater than 100 characters." })
    name?: string;

    @Field(() => String, { nullable: true })
    @IsOptional()
    @MaxLength(255, { message: "Name cannot be greater than 255 characters." })
    description?: string | null;

    @Field(() => CategoryType, { nullable: true })
    @IsOptional()
    @IsEnum(CategoryType, { message: "CategoryType must be a valid option: NOTE, TASK." })
    categoryType?: CategoryType;
}

@InputType()
export class CategoryFilterInput {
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
    @MaxLength(100, { message: "Name cannot be greater than 100 characters." })
    name?: string;

    @Field(() => CategoryType, { nullable: true })
    @IsOptional()
    @IsEnum(CategoryType, { message: "CategoryType must be a valid option: NOTE, TASK." })
    categoryType?: CategoryType;
}
