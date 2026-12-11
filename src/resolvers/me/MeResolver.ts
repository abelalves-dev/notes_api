import { Query, Resolver } from "type-graphql";

@Resolver()
export class MeResolver {
    @Query(() => String)
    async me(): Promise<string> {
        return "Hello World! I'm Notes API. This is the me query, which is protected by authentication.";
    }
}
