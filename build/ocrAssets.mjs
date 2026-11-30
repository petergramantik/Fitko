import { readFileSync } from "node:fs";

const model = new URL(
  "../node_modules/@tesseract.js-data/ces/4.0.0_best_int/ces.traineddata.gz",
  import.meta.url,
);
const fileName = "ocr/ces.traineddata.gz";

export function ocrAssets() {
  return {
    name: "fitko-local-ocr",
    configureServer(server) {
      server.middlewares.use((request, response, next) => {
        if (request.url?.split("?")[0] !== server.config.base + fileName)
          return next();
        response.setHeader("Content-Type", "application/gzip");
        response.end(readFileSync(model));
      });
    },
    generateBundle() {
      this.emitFile({ type: "asset", fileName, source: readFileSync(model) });
    },
  };
}
