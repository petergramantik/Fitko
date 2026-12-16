import { opensetCatalog } from "./build/opensetCatalog.ts";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { ocrAssets } from "./build/ocrAssets.mjs";
import { precache } from "./build/precache.mjs";

export default defineConfig({
  plugins: [react(), ocrAssets(), opensetCatalog(), precache()],
  base: "/Fitko/",
});
