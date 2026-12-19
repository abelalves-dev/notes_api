import { CATEGORY_CREATE_ERROR, USER_NOT_AUTHENTICATED } from "@config/constatns";
import { CategoryDTO, ListCategoryDTO, toCategoryDTO } from "@dtos/CategoryDTO";
import { Category } from "@entities/Category";
import { CategoryCreateInput, CategoryFilterInput } from "@inputs/CategoryInput";
import { GraphQLContext } from "@middlewares/context/GraphQLContext";
import { noteContext } from "@middlewares/context/NoteContext";
import { isLogged } from "@utils/isLogged";
import { Arg, Authorized, Ctx, Mutation, Query, Resolver } from "type-graphql";
import { ILike } from "typeorm";

@Resolver()
export class CategoryResolver {
    @Authorized("ADMIN", "PREMIUM", "BASIC")
    @Query(() => ListCategoryDTO)
    async categoryQuery(
        @Ctx() { user }: GraphQLContext,
        @Arg("input") input: CategoryFilterInput,
    ): Promise<ListCategoryDTO> {
        await isLogged(user);

        return await noteContext({ id: user!.id }, async (em) => {
            const [categories, total] = await em.findAndCount(Category, {
                where: {
                    userId: user!.id,
                    ...(input.id && { id: input.id }),
                    ...(input.name && { name: ILike(`%${input.name}%`) }),
                    ...(input.categoryType && { categoryType: input.categoryType }),
                },
                take: input.limit ?? 20,
                skip: input.offset ?? 0,
                order: {
                    name: "ASC"
                },
            });

            return {
                categories: categories.map(c => toCategoryDTO(c)),
                total
            }
        });
    }

    @Authorized("ADMIN", "PREMIUM", "BASIC")
    @Mutation(() => CategoryDTO)
    async categoryCreate(
        @Ctx() { user }: GraphQLContext,
        @Arg("input") input: CategoryCreateInput,
    ): Promise<CategoryDTO> {
        await isLogged(user);

        return await noteContext({ id: user!.id }, async (em) => {
            try {
                const category = em.create(Category, {
                    ...input,
                    userId: user!.id
                });

                await category.save();

                return toCategoryDTO(category);
            } catch (error) {
                console.error(error);

                throw new Error(CATEGORY_CREATE_ERROR);
            }
        });
    }
}