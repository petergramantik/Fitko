import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { precache } from "./build/precache.mjs";

export default defineConfig({
  plugins: [react(), precache()],
  base: "/Fitko/",
});
