import {
    CATEGORY_CREATE_FAILED,
    CATEGORY_DELETE_FAILED,
    CATEGORY_DELETE_SUCCESS,
    CATEGORY_QUERY_FAILED,
    CATEGORY_UPDATE_FAILED,
} from "@config/constatns";
import { CategoryDTO, ListCategoryDTO, toCategoryDTO } from "@dtos/CategoryDTO";
import { MessageDTO } from "@dtos/MessageDTO";
import { Category } from "@entities/Category";
import {
    CategoryCreateInput,
    CategoryFilterInput,
    CategoryUpdateInput,
} from "@inputs/CategoryInput";
import { IdInput } from "@inputs/IdInput";
import { GraphQLContext } from "@middlewares/context/GraphQLContext";
import { noteContext } from "@middlewares/context/NoteContext";
import { isLogged } from "@utils/validators/isLogged";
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
            try {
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
                        name: "ASC",
                    },
                });

                return {
                    categories: categories.map((c) => toCategoryDTO(c)),
                    total,
                };
            } catch (error) {
                console.error(error);

                throw new Error(CATEGORY_QUERY_FAILED);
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
                    userId: user!.id,
                });

                await em.save(category);

                return toCategoryDTO(category);
            } catch (error) {
                console.error(error);

                throw new Error(CATEGORY_CREATE_FAILED);
            }
        });
    }

    @Authorized("ADMIN", "PREMIUM", "BASIC")
    @Mutation(() => CategoryDTO)
    async categoryUpdate(
        @Ctx() { user }: GraphQLContext,
        @Arg("idInput") idInput: IdInput,
        @Arg("input") input: CategoryUpdateInput,
    ): Promise<CategoryDTO> {
        await isLogged(user);

        return await noteContext({ id: user!.id }, async (em) => {
            try {
                const category = await em.findOneOrFail(Category, {
                    where: { id: idInput.id, userId: user?.id },
                });

                Object.assign(category, input);

                await em.save(category);

                return toCategoryDTO(category);
            } catch (error) {
                console.error(error);

                throw new Error(CATEGORY_UPDATE_FAILED);
            }
        });
    }

    @Authorized("ADMIN", "PREMIUM", "BASIC")
    @Mutation(() => MessageDTO)
    async categoryDelete(
        @Ctx() { user }: GraphQLContext,
        @Arg("input") input: IdInput,
    ): Promise<MessageDTO> {
        await isLogged(user);

        return await noteContext({ id: user!.id }, async (em) => {
            try {
                const category = await em.findOneOrFail(Category, {
                    where: { id: input.id, userId: user?.id },
                });

                await em.softRemove(category);

                return { message: CATEGORY_DELETE_SUCCESS };
            } catch (error) {
                console.error(error);

                throw new Error(CATEGORY_DELETE_FAILED);
            }
        });
    }
}
