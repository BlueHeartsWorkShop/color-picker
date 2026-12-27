import path from "node:path";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

const root = path.resolve(import.meta.dirname, "../..");

// SITE_BASE is set by the Pages workflow (e.g. /color-picker/).
export default defineConfig({
  base: process.env.SITE_BASE ?? "/",
  plugins: [react()],
  resolve: {
    alias: {
      "@blueheartsworkshop/color-picker-core/styles.css": path.join(root, "packages/core/src/styles.css"),
      "@blueheartsworkshop/color-picker-core": path.join(root, "packages/core/src/index.ts"),
      "@blueheartsworkshop/color-picker-react/styles.css": path.join(root, "packages/core/src/styles.css"),
      "@blueheartsworkshop/color-picker-react": path.join(root, "packages/react/src/index.ts"),
    },
  },
});
