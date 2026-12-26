import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";
import { packageLayerRules } from "./eslint.layers.mjs";

// For packages/ only. Each app has its own config.
export default defineConfig([...nextVitals, ...nextTs, ...packageLayerRules, globalIgnores(["applications/**", "services/**"])]);
