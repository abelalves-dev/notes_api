import js from "@eslint/js";
import { defineConfig } from "eslint/config";
import tseslint from "typescript-eslint";
import prettier from "eslint-config-prettier";
import simpleImportSort from "eslint-plugin-simple-import-sort";
import unusedImports from "eslint-plugin-unused-imports";

export default defineConfig(
    {
        ignores: ["dist/**", "coverage/**", "node_modules/**"],
    },
    ...tseslint.configs.recommended,
    {
        files: ["**/*.{js,mjs,cjs}"],
        ...js.configs.recommended,
    },
    {
        files: ["**/*.ts"],
        plugins: {
            "unused-imports": unusedImports,
            "simple-import-sort": simpleImportSort,
        },
        rules: {
            "unused-imports/no-unused-imports": "error",
            "simple-import-sort/imports": "error",
            "simple-import-sort/exports": "error",
            "@typescript-eslint/no-unused-vars": [
                "warn",
                {
                    argsIgnorePattern: "^_",
                    varsIgnorePattern: "^_",
                    caughtErrorsIgnorePattern: "^_",
                },
            ],
        },
    },
    prettier,
    {
        rules: {
            semi: ["error", "always"],
        },
    },
);
