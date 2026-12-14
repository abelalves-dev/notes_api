import "dotenv/config";

const DEFAULT_TOKEN_EXPIRATION = "1h";
const DEFAULT_REFRESH_EXPIRATION = "7d";

const SECONDS_PER_UNIT: Record<string, number> = {
    s: 1,
    m: 60,
    h: 3600,
    d: 86400,
};

function parseExpiresIn(value: string): number {
    const match = /^(\d+)([smhd])?$/i.exec(value.trim());

    if (!match) throw new Error(`Invalid JWT expiration value: "${value}".`);

    const amount = Number(match[1]);
    const unit = (match[2] ?? "s").toLowerCase();

    return amount * SECONDS_PER_UNIT[unit];
}

export interface EnvConfig {
    nodeEnv: string;
    clientOrigin: string;
    jwt: {
        secret: string;
        expiresIn: number;
        refreshSecret: string;
        refreshExpiresIn: number;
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
        expiresIn: parseExpiresIn(process.env.JWT_EXPIRES_IN ?? DEFAULT_TOKEN_EXPIRATION),
        refreshSecret: process.env.JWT_REFRESH_SECRET ?? process.env.JWT_SECRET ?? "",
        refreshExpiresIn: parseExpiresIn(
            process.env.JWT_REFRESH_EXPIRES_IN ?? DEFAULT_REFRESH_EXPIRATION,
        ),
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
