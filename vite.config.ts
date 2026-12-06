import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

// The UI lives in web/ and builds to dist/, which Express serves.
// Tests are collected from the whole project, so one `npm test` runs server and web tests.
export default defineConfig({
  root: "web",
  plugins: [react()],
  build: { outDir: "../dist", emptyOutDir: true },
  test: {
    dir: import.meta.dirname,
    setupFiles: [`${import.meta.dirname}/web/test-setup.ts`],
  },
});
