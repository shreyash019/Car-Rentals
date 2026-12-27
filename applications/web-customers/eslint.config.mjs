import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";
import { appLayerRules } from "../../eslint.layers.mjs";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  ...appLayerRules,
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // Files that the browser tests write:
    "test-results/**",
  ]),
]);

export default eslintConfig;
