import { Category } from "@entities/Category";
import { CategoryType } from "@utils/enums/categoryType";
import { Field, Int, ObjectType } from "type-graphql";

@ObjectType()
export class CategoryDTO {
    @Field(() => String)
    id: string;

    @Field(() => String)
    name: string;

    @Field(() => String, { nullable: true })
    description?: string | null;

    @Field(() => CategoryType)
    categoryType: CategoryType;

    @Field(() => String)
    createdAt: string;
}

@ObjectType()
export class ListCategoryDTO {
    @Field(() => [CategoryDTO])
    categories: CategoryDTO[];

    @Field(() => Int)
    total: number;
}

export function toCategoryDTO(category: Category): CategoryDTO {
    return {
        id: category.id,
        name: category.name,
        description: category.description,
        categoryType: category.categoryType,
        createdAt: category.createdAt.toISOString(),
    };
}
