import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";

const worker = new URL("../src/storage/serviceWorker.js", import.meta.url);
const publicFiles = [
  "manifest.webmanifest",
  "fitko-icon.svg",
  "fitko-icon-192.png",
  "fitko-icon-512.png",
];

export function precache() {
  let base;
  return {
    name: "fitko-offline-shell",
    apply: "build",
    enforce: "post",
    configResolved(config) {
      base = config.base;
    },
    generateBundle(_options, bundle) {
      const template = readFileSync(worker, "utf8");
      const hash = createHash("sha256").update(base).update(template);
      const built = Object.values(bundle)
        .filter((output) => !output.fileName.endsWith(".map"))
        .sort((a, b) => a.fileName.localeCompare(b.fileName));
      for (const output of built) {
        hash
          .update(output.fileName)
          .update(output.type === "asset" ? output.source : output.code);
      }
      for (const name of publicFiles) {
        hash.update(
          readFileSync(new URL("../public/" + name, import.meta.url)),
        );
      }
      const paths = [...built.map((entry) => entry.fileName), ...publicFiles];
      if (!paths.includes("index.html"))
        this.error("Offline shell needs index.html");
      const source = template
        .replace(
          '"__FITKO_CACHE_VERSION__"',
          JSON.stringify(hash.digest("hex").slice(0, 20)),
        )
        .replace('"__FITKO_BASE_URL__"', JSON.stringify(base))
        .replace(
          '"__FITKO_APP_SHELL__"',
          JSON.stringify(paths.map((path) => base + path)),
        );
      this.emitFile({ type: "asset", fileName: "sw.js", source });
      if (process.env.GITHUB_SHA) {
        this.emitFile({
          type: "asset",
          fileName: "release.json",
          source: JSON.stringify({ commit: process.env.GITHUB_SHA }) + "\n",
        });
      }
    },
  };
}
