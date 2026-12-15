import http from "node:http";

import { expressMiddleware } from "@as-integrations/express5";
import { env } from "@config/env";
import { createApolloServer } from "@server/apolloServer";
import { buildContext } from "@server/context";
import cors from "cors";
import express from "express";

const app = express();
const httpServer = http.createServer(app);
const apolloServer = createApolloServer(httpServer);

async function main(): Promise<void> {
    await apolloServer.start();

    app.use(
        "/graphql",
        cors({ origin: env.clientOrigin, credentials: true }),
        express.json(),
        expressMiddleware(apolloServer, { context: buildContext }),
    );

    await new Promise<void>((resolve) => httpServer.listen(4000, resolve));

    console.log("Server ready at http://localhost:4000/graphql");
}

void main();
