import "reflect-metadata";

import type { Server } from "node:http";

import { ApolloServer } from "@apollo/server";
import { ApolloServerPluginDrainHttpServer } from "@apollo/server/plugin/drainHttpServer";
import { resolvers } from "@resolvers/resolvers";
import { buildSchemaSync } from "type-graphql";

export const schema = buildSchemaSync({ resolvers });

export function createApolloServer(httpServer: Server) {
    return new ApolloServer({
        schema,
        plugins: [ApolloServerPluginDrainHttpServer({ httpServer })],
    });
}
