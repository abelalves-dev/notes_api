import "dotenv/config";

export interface EnvConfig {
    nodeEnv: string;
    jwt: {
        secret: string;
    };
    db: {
        host: string;
        port: number;
        username: string;
        password: string;
        database: string;
        synchronize: boolean;
    };
}

export const env: EnvConfig = {
    nodeEnv: process.env.NODE_ENV ?? "development",
    jwt: {
        secret: process.env.JWT_SECRET ?? "",
    },
    db: {
        host: process.env.DB_HOST ?? "localhost",
        port: Number(process.env.DB_PORT ?? 5432),
        username: process.env.DB_USER ?? "postgres",
        password: process.env.DB_PASSWORD ?? "postgres",
        database: process.env.DB_NAME ?? "notes_api",
        synchronize: process.env.DB_SYNCHRONIZE === "true",
    },
};
