type LocalModel = {
  availability: () => Promise<
    "available" | "downloadable" | "downloading" | "unavailable"
  >;
  create: () => Promise<{
    prompt: (text: string) => Promise<string>;
    destroy: () => void;
  }>;
};

export const localModel = () =>
  (globalThis as typeof globalThis & { LanguageModel?: LocalModel })
    .LanguageModel;

export async function summarizeWeek(model: LocalModel, metrics: string) {
  const session = await model.create();
  try {
    return await session.prompt(
      "Česky shrň poslední týden sportovce maximálně třemi krátkými větami. " +
        "Použij pouze následující souhrn. Nepřidávej tréninkové ani zdravotní rady a neměň číselné hodnoty.\n" +
        metrics,
    );
  } finally {
    session.destroy();
  }
}
