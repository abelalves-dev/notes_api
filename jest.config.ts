import type { Config } from "jest";

const config: Config = {
    preset: "ts-jest",
    testEnvironment: "node",
    roots: ["<rootDir>/src"],
    testMatch: ["**/__tests__/**/*.ts", "**/?(*.)+(spec|test).ts"],
    moduleFileExtensions: ["ts", "js", "json"],
    moduleNameMapper: {
        "^@config/(.*)$": "<rootDir>/src/config/$1",
        "^@controllers/(.*)$": "<rootDir>/src/controllers/$1",
        "^@dtos/(.*)$": "<rootDir>/src/dtos/$1",
        "^@entities/(.*)$": "<rootDir>/src/entities/$1",
        "^@inputs/(.*)$": "<rootDir>/src/inputs/$1",
        "^@middlewares/(.*)$": "<rootDir>/src/middlewares/$1",
        "^@models/(.*)$": "<rootDir>/src/models/$1",
        "^@repositories/(.*)$": "<rootDir>/src/repositories/$1",
        "^@resolvers/(.*)$": "<rootDir>/src/resolvers/$1",
        "^@routes/(.*)$": "<rootDir>/src/routes/$1",
        "^@server/(.*)$": "<rootDir>/src/server/$1",
        "^@utils/(.*)$": "<rootDir>/src/utils/$1",
    },
    clearMocks: true,
    collectCoverageFrom: ["src/**/*.ts", "!src/**/*.d.ts"],
    coverageDirectory: "coverage",
};

export default config;
