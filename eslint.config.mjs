import { dirname } from "node:path";
import { fileURLToPath } from "node:url";
import coreWebVitals from "eslint-config-next/core-web-vitals";
import typescript from "eslint-config-next/typescript";

const __dirname = dirname(fileURLToPath(import.meta.url));

const eslintConfig = [
  ...coreWebVitals,
  ...typescript,
  {
    settings: {
      next: {
        rootDir: __dirname,
      },
    },
    rules: {
      "@next/next/no-img-element": "off",
    },
  },
];

export default eslintConfig;
