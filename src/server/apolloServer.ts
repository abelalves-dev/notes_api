import "reflect-metadata";

import type { Server } from "node:http";

import { ApolloServer } from "@apollo/server";
import { ApolloServerPluginDrainHttpServer } from "@apollo/server/plugin/drainHttpServer";
import { type GraphQLContext } from "@middlewares/context/GraphQLContext";
import { resolvers } from "@resolvers/resolvers";
import { authChecker } from "@server/authChecker";
import { buildSchemaSync } from "type-graphql";

export const schema = buildSchemaSync({ resolvers, authChecker });

export function createApolloServer(httpServer: Server): ApolloServer<GraphQLContext> {
    return new ApolloServer<GraphQLContext>({
        schema,
        plugins: [ApolloServerPluginDrainHttpServer({ httpServer })],
    });
}
