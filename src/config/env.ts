import "dotenv/config";

export interface EnvConfig {
    nodeEnv: string;
    clientOrigin: string;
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
    passwd: {
        salt: number;
    };
    mfa: {
        digits: number;
        period: number;
        algorithm: string;
    };
}

export const env: EnvConfig = {
    nodeEnv: process.env.NODE_ENV ?? "development",
    clientOrigin: process.env.CLIENT_ORIGIN ?? "http://localhost:3000",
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
    passwd: {
        salt: Number(process.env.SALT ?? 0),
    },
    mfa: {
        digits: Number(process.env.MFA_DIGITS ?? 6),
        period: Number(process.env.MFA_PERIOD ?? 30),
        algorithm: process.env.MFA_ALGORITHM ?? "SHA1",
    },
};
