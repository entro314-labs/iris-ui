import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

export default defineConfig([
  ...nextVitals,
  ...nextTs,
  // beautiful-ui's components predate the React Compiler lint rules; they are reported as warnings until they are reworked.
  { files: ["src/components/**"], rules: { "react-hooks/set-state-in-effect": "warn", "react-hooks/refs": "warn" } },
  globalIgnores(["node_modules/**", ".next/**", ".nope/**", "public/**", "dist/**", "design-system/**", "scripts/bundle/libsrc/**", "scripts/bundle/shims/**", "next-env.d.ts"]),
]);
