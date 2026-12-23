import { defineConfig, globalIgnores } from "eslint/config";
import tseslint from "typescript-eslint";

export default defineConfig(
  globalIgnores(["dist/", "src/prisma/contract.d.ts"]),
  {
    files: ["src/**/*.ts", "prisma.config.ts"],
    extends: [tseslint.configs.recommended],
  },
);
