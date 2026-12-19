import { USER_NOT_AUTHENTICATED } from "@config/constatns";
import { ListCategoryDTO, toCategoryDTO } from "@dtos/CategoryDTO";
import { Category } from "@entities/Category";
import { CategoryFilterInput } from "@inputs/CategoryInput";
import { GraphQLContext } from "@middlewares/context/GraphQLContext";
import { noteContext } from "@middlewares/context/NoteContext";
import { Arg, Authorized, Ctx, Query, Resolver } from "type-graphql";
import { ILike } from "typeorm";

@Resolver()
export class CategoryResolver {
    @Authorized("ADMIN", "PREMIUM", "BASIC")
    @Query(() => ListCategoryDTO)
    async categoryQuery(
        @Ctx() { user }: GraphQLContext,
        @Arg("input") input: CategoryFilterInput,
    ): Promise<ListCategoryDTO> {
        if (!user) throw new Error(USER_NOT_AUTHENTICATED);

        return await noteContext({ id: user?.id }, async (em) => {
            const [categories, total] = await em.findAndCount(Category, {
                where: {
                    userId: user.id,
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
}