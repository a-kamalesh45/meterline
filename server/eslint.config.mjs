import tseslint from "typescript-eslint";

export default [
    ...tseslint.configs.recommended,
    {
        // Express identifies error middleware by its four-argument signature.
        rules: { "@typescript-eslint/no-unused-vars": ["error", { argsIgnorePattern: "^_" }] },
    },
];
