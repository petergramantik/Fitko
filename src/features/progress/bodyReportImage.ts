import { createWorker, OEM, PSM, type Worker } from "tesseract.js";
import workerPath from "tesseract.js/dist/worker.min.js?url";
import corePath from "tesseract.js-core/tesseract-core-lstm.wasm.js?url";
import {
  imageBodyReport,
  type BodyReport,
  type ReportWord,
} from "./bodyReport";

async function readWords(
  worker: Worker,
  canvas: HTMLCanvasElement,
): Promise<ReportWord[]> {
  const { data } = await worker.recognize(
    canvas,
    {},
    { blocks: true, text: false },
  );
  return (data.blocks ?? []).flatMap((block) =>
    block.paragraphs.flatMap((paragraph) =>
      paragraph.lines.flatMap((line) => line.words),
    ),
  );
}

async function retryPrimaryTable(worker: Worker, canvas: HTMLCanvasElement) {
  const top = Math.floor(canvas.height * 0.115);
  const width = Math.ceil(canvas.width * 0.355);
  const height = Math.ceil(canvas.height * 0.176);
  const crop = document.createElement("canvas");
  crop.width = 2 * width;
  crop.height = 2 * height;
  const ctx = crop.getContext("2d");
  if (!ctx) return [];
  ctx.drawImage(canvas, 0, top, width, height, 0, 0, crop.width, crop.height);
  return (await readWords(worker, crop)).map(({ bbox, ...word }) => ({
    ...word,
    bbox: {
      x0: bbox.x0 / 2,
      x1: bbox.x1 / 2,
      y0: bbox.y0 / 2 + top,
      y1: bbox.y1 / 2 + top,
    },
  }));
}

async function reportCanvas(file: File) {
  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    if (
      !image.width ||
      !image.height ||
      image.width * image.height > 35_000_000
    )
      throw Error("Obrázek má neplatné nebo příliš velké rozměry.");
    const scale = Math.min(2400 / Math.max(image.width, image.height), 2);
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(image.width * scale);
    canvas.height = Math.round(image.height * scale);
    const ctx = canvas.getContext("2d");
    if (!ctx) throw Error("Prohlížeč nepodporuje načtení obrázku.");
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
    return canvas;
  } finally {
    URL.revokeObjectURL(url);
  }
}

export async function readReportImage(
  file: File,
  progress: (percent: number) => void,
): Promise<BodyReport> {
  const [canvas, input] = await Promise.all([
    reportCanvas(file),
    file.arrayBuffer(),
  ]);
  let fail: (cause?: unknown) => void = () => {};
  const engineFailure = new Promise<never>((_, reject) => {
    fail = reject;
  });
  const worker = await Promise.race([
    createWorker("ces", OEM.LSTM_ONLY, {
      workerPath,
      corePath,
      langPath: import.meta.env.BASE_URL + "ocr",
      workerBlobURL: false,
      cacheMethod: "none",
      errorHandler: fail,
      logger(message) {
        if (message.status === "recognizing text")
          progress(Math.round(message.progress * 95));
      },
    }),
    engineFailure,
  ]).catch(() => {
    throw Error("Nepodařilo se spustit místní čtení reportu.");
  });
  try {
    await worker.setParameters({ tessedit_pageseg_mode: PSM.SPARSE_TEXT });
    const words = await readWords(worker, canvas);
    const report = imageBodyReport(words, canvas.width, canvas.height);
    if (
      report.date &&
      ["weight", "fat", "water", "musclePercent"].some(
        (key) => !Object.hasOwn(report.values, key),
      )
    ) {
      const additional = imageBodyReport(
        await retryPrimaryTable(worker, canvas),
        canvas.width,
        canvas.height,
      );
      report.values = { ...additional.values, ...report.values };
      report.uncertain = [
        ...new Set([...report.uncertain, ...additional.uncertain]),
      ];
    }
    if (!Object.keys(report.values).length)
      throw Error(
        "Z obrázku se nepodařilo načíst hodnoty. Použij celý, ostrý snímek reportu.",
      );
    const fingerprint = Array.from(
      new Uint8Array(await crypto.subtle.digest("SHA-256", input)),
      (byte) => byte.toString(16).padStart(2, "0"),
    ).join("");
    progress(100);
    return { ...report, fingerprint };
  } finally {
    await worker.terminate();
  }
}
