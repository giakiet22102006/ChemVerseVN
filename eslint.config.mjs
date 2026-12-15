import { dirname } from "path";
import { fileURLToPath } from "url";
import { FlatCompat } from "@eslint/eslintrc";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const compat = new FlatCompat({
  baseDirectory: __dirname,
});

const eslintConfig = [
  {
    ignores: [
      ".next/**",
      "node_modules/**",
      "out/**",
      "build/**",
      "next-env.d.ts",
      "public/**",
      "bin/**",
    ],
  },
  ...compat.extends("next/core-web-vitals", "next/typescript"),
  {
    rules: {
      "@typescript-eslint/no-explicit-any": "warn",
      "@typescript-eslint/no-unused-vars": [
        "warn",
        { argsIgnorePattern: "^_", varsIgnorePattern: "^_" },
      ],
      "react/no-unescaped-entities": "off",
      "@next/next/no-img-element": "warn",
      "no-empty": ["warn", { allowEmptyCatch: false }],
      "max-depth": ["warn", 4],
      "no-console": ["warn", { allow: ["warn", "error"] }],
      complexity: ["warn", 20],
    },
  },
  {
    files: ["src/lib/observability.ts", "tests/**", "scripts/**", "prisma/**"],
    rules: {
      "no-console": "off",
    },
  },
];

export default eslintConfig;
