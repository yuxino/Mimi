import js from "@eslint/js";
import globals from "globals";
import reactHooks from "eslint-plugin-react-hooks";
import reactRefresh from "eslint-plugin-react-refresh";
import tseslint from "typescript-eslint";

export default tseslint.config(
  { ignores: ["dist", "**/target", "work", ".cargo-home", ".npm-cache"] },
  {
    extends: [js.configs.recommended, ...tseslint.configs.recommended],
    files: ["**/*.{ts,tsx}"],
    languageOptions: {
      ecmaVersion: 2022,
      globals: globals.browser,
    },
    plugins: {
      "react-hooks": reactHooks,
      "react-refresh": reactRefresh,
    },
    rules: {
      ...reactHooks.configs.recommended.rules,
      "no-alert": "error",
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: ["dotenv", "dotenv/*"],
              message: "Production frontend code must not load .env files.",
            },
          ],
        },
      ],
      "react-refresh/only-export-components": [
        "warn",
        { allowConstantExport: true },
      ],
    },
  },
  {
    files: ["src/windows/overlay/**/*.{ts,tsx}"],
    ignores: ["**/*.test.{ts,tsx}", "**/tests/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: ["**/windows/settings/**", "../settings", "../settings/**", "../../settings", "../../settings/**"],
              message: "Do not import settings UI into the subtitle overlay window.",
            },
          ],
        },
      ],
    },
  },
  {
    files: ["src/**/*.{ts,tsx}"],
    ignores: [
      "src/lib/i18n.ts",
      "src/lib/locales/**/*.{ts,tsx}",
      "src/lib/generated/**/*.{ts,tsx}",
      "**/*.test.{ts,tsx}",
      "**/tests/**/*.{ts,tsx}",
    ],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: ["**/generated/providerCopy/*"],
              message: "Read localized provider copy through I18N.provider instead of importing per-locale generated modules.",
            },
          ],
        },
      ],
    },
  }
);
