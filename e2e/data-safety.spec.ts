import { encodeFitkoV2, decodeFitkoV2, sha256 } from "../src/domain/fitkoV2.ts";
import { readFile } from "node:fs/promises";
import { expect, test as base, type Locator, type Page } from "@playwright/test";
import { preview } from "vite";

const updatedTitle = "Fitko · testovací aktualizace";

const test = base.extend<{ app: { url: string; publishUpdate: () => void } }>({
  app: async ({}, use) => {
    const [html, worker] = await Promise.all([
      readFile("dist/index.html", "utf8"),
      readFile("dist/sw.js", "utf8"),
    ]);
    const nextHtml = html.replace(
      "<title>Fitko</title>",
      `<title>${updatedTitle}</title>`,
    );
    const nextWorker = worker.replace(
      /(const CACHE = CACHE_PREFIX \+ )"[a-f0-9]+"/,
      '$1"regression-update"',
    );
    expect(nextHtml).not.toBe(html);
    expect(nextWorker).not.toBe(worker);

    let updated = false;
    const server = await preview({
      preview: { host: "127.0.0.1", port: 0 },
      plugins: [
        {
          name: "regression-update",
          configurePreviewServer({ config, middlewares }) {
            middlewares.use((request, response, next) => {
              if (!updated) return next();
              const path = request.url?.split("?")[0];
              if (path === config.base + "sw.js") {
                response.setHeader("Content-Type", "application/javascript");
                return response.end(nextWorker);
              }
              if (path === config.base || path === config.base + "index.html") {
                response.setHeader("Content-Type", "text/html; charset=utf-8");
                return response.end(nextHtml);
              }
              next();
            });
          },
        },
      ],
    });
    try {
      await use({
        url: server.resolvedUrls!.local[0],
        publishUpdate: () => {
          updated = true;
        },
      });
    } finally {
      await server.close();
    }
  },
});

async function openControlled(page: Page, url: string) {
  await page.goto(url);
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
}

async function recordSet(page: Page) {
  await page.getByRole("button", { name: "Trénink", exact: true }).click();
  await page.locator(".training-tile").filter({hasText: /Trénink A/}).click();
  await page.getByLabel("Váha, série 1", { exact: true }).fill("12.5");
  await page.getByLabel("Opakování, série 1", { exact: true }).fill("8");
  await page
    .getByRole("button", { name: "Potvrdit sérii 1", exact: true })
    .click();
  await expect(
    page.getByText("12.5 kg na ruku × 8", { exact: true }),
  ).toBeVisible();
}

async function openSettings(page: Page) {
  await page.getByRole("button", { name: "Více", exact: true }).click();
  await page.getByRole("button", { name: "Nastavení a zálohy" }).click();
}

test("an offline HIIT draft keeps its intervals and saves exactly one non-strength activity", async ({
  app,
  page,
  context,
}) => {
  await page.clock.install({ time: new Date("2026-04-06T13:00:00+02:00") });
  await openControlled(page, app.url);
  await page.getByRole("button", { name: "Trénink", exact: true }).click();
  await page.getByText("Správa tréninkových plánů", {exact:true}).click();
  await page.locator(".timed-plans").getByText("HIIT s kettlebellem", { exact: true }).click();
  await page
    .locator(".timed-plans")
    .getByRole("button", { name: "Upravit plán", exact: true })
    .click();
  const intervals = page.locator(".timed-edit-step");
  await intervals.nth(1).getByLabel("Délka (s)", { exact: true }).fill("10");
  await intervals.nth(2).getByLabel("Délka (s)", { exact: true }).fill("12");
  await page.getByRole("button", { name: "Uložit nárazový plán" }).click();
  await expect(page.locator(".timed-plans").getByRole("status")).toHaveText(
    "Plán uložen.",
  );
  await page.locator(".timed-plans").getByText("HIIT s kettlebellem", { exact: true }).click();
  await page.getByRole("button", { name: "Zahájit HIIT", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Rozcvičení" })).toBeVisible();
  await page.getByRole("button", { name: "Další krok", exact: true }).click();
  await expect(page.getByRole("timer")).toHaveText("0:10");
  await page.getByRole("button", { name: "Spustit časovač" }).click();
  await expect(page.getByRole("button", { name: "Pozastavit" })).toBeVisible();
  await page.clock.runFor(3000);
  await page.getByRole("button", { name: "Pozastavit" }).click();
  await expect(
    page.getByRole("button", { name: "Pokračovat", exact: true }),
  ).toBeVisible();
  const remaining = await page.getByRole("timer").innerText();
  expect(remaining).toMatch(/^0:0[5-8]$/);
  await context.setOffline(true);
  await page.reload();
  await expect(page.getByRole("timer")).toHaveText(remaining);
  await page.getByText("Technika provedení", { exact: true }).click();
  const art = page.locator(".timed-technique img");
  await expect(art).toHaveCount(3);
  for (const frame of await art.all()) {
    await frame.scrollIntoViewIfNeeded();
    expect(
      await frame.evaluate(async (img: HTMLImageElement) => {
        await img.decode();
        return img.naturalWidth;
      }),
    ).toBeGreaterThan(0);
  }
  await page.getByRole("button", { name: "Pokračovat", exact: true }).click();
  await expect(page.getByRole("button", { name: "Pozastavit" })).toBeVisible();
  await page.clock.runFor(8000);
  await expect(
    page.getByRole("heading", { name: "Pauza", exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Přeskočit pauzu" }).click();
  await expect(
    page.getByRole("heading", { name: "Jumping jacks" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Ukončit a zobrazit souhrn" }).click();
  await expect(page.getByText(/1 z 10 celých úseků/)).toBeVisible();
  await page.getByLabel(/Náročnost RPE/).fill("6");
  await page
    .getByRole("button", { name: "Uložit aktivitu", exact: true })
    .click();
  const history = page
    .locator(".history-card")
    .filter({ hasText: "HIIT s kettlebellem" });
  await expect(history).toHaveCount(1);
  await expect(history).toContainText("1/10 celých úseků · RPE 6");
  await expect(
    page.getByText(/1 uložených aktivit · z toho 0 silových/),
  ).toBeVisible();
  await page.getByRole("button", { name: "Kalendář", exact: true }).click();
  await expect(page.locator(".history-card").filter({ hasText: "HIIT s kettlebellem" })).toHaveCount(0);
  await page.getByRole("button", { name: "Progres", exact: true }).click();
  await expect(page.locator(".history-card").filter({ hasText: "HIIT s kettlebellem" })).toHaveCount(1);
});

test("a timed plan can be copied, rearranged, renamed and archived without changing an active draft", async ({
  app,
  page,
}) => {
  await page.clock.install({ time: new Date("2026-04-06T13:00:00+02:00") });
  await openControlled(page, app.url);
  const openPlans = async () => {
    await page.getByRole("button", { name: "Trénink", exact: true }).click();
    await page.getByText("Správa tréninkových plánů", {exact:true}).click();
  };
  const timed = page.locator(".timed-plans");
  await openPlans();
  await timed.getByText("Mobilita celého těla", { exact: true }).click();
  await timed.getByRole("button", { name: "Kopírovat", exact: true }).click();
  await timed
    .getByLabel("Název plánu", { exact: true })
    .fill("Krátká mobilita");
  await timed.getByRole("button", { name: "Posunout úsek 1 dolů" }).click();
  await timed
    .getByRole("button", { name: "Odebrat úsek 1", exact: true })
    .click();
  await timed
    .locator(".timed-edit-step")
    .first()
    .getByLabel("Délka (s)")
    .fill("25");
  await timed.getByRole("button", { name: "Uložit nárazový plán" }).click();
  await timed.getByText("Krátká mobilita", { exact: true }).click();
  const ankleCard = timed
    .locator(".timed-plan[open] > ol .plan-exercise")
    .filter({
      has: page.getByText("Kotníky u stěny", { exact: true }),
    });
  await ankleCard.locator(".plan-exercise-name").click();
  await expect(ankleCard.locator("img")).toHaveCount(3);
  await timed.getByRole("button", { name: "Zahájit mobilitu" }).click();
  await expect(page.getByRole("timer")).toHaveText("0:25");
  await openPlans();
  await timed.getByText("Krátká mobilita", { exact: true }).click();
  await timed.getByRole("button", { name: "Upravit plán" }).click();
  await timed
    .getByLabel("Název plánu", { exact: true })
    .fill("Mobilita po úpravě");
  await timed
    .locator(".timed-edit-step")
    .first()
    .getByLabel("Délka (s)")
    .fill("35");
  await timed.getByRole("button", { name: "Uložit nárazový plán" }).click();
  await timed.getByText("Mobilita po úpravě", { exact: true }).click();
  await timed.getByRole("button", { name: "Archivovat", exact: true }).click();
  await expect(timed.getByRole("status")).toHaveText("Plán je v archivu.");
  await timed.getByText("Archiv nárazových plánů", { exact: true }).click();
  await timed.getByRole("button", { name: "Obnovit plán" }).click();
  await timed
    .getByRole("button", { name: "Pokračovat v rozpracovaném tréninku" })
    .click();
  await expect(
    page.getByRole("heading", { name: "Krátká mobilita", exact: true }),
  ).toBeVisible();
  await expect(page.getByRole("timer")).toHaveText("0:25");
  await page.getByRole("button", { name: "Spustit časovač" }).click();
  await expect(page.getByRole("button", { name: "Pozastavit" })).toBeVisible();
  await page.clock.runFor(2000);
  await page.getByRole("button", { name: "Ukončit a zobrazit souhrn" }).click();
  await page.getByRole("button", { name: "Uložit aktivitu" }).click();
  const history = page
    .locator(".history-card")
    .filter({ hasText: "Krátká mobilita" });
  await history.getByText("Sestava při spuštění", { exact: true }).click();
  await expect(history).toContainText("Kotníky u stěny · 25 s");
});

test("offline draft survives a failed save and can then be saved once", async ({
  app,
  page,
  context,
}) => {
  await openControlled(page, app.url);
  await recordSet(page);
  const draft = page.getByText("12.5 kg na ruku × 8", { exact: true });

  await context.setOffline(true);
  await page.reload();
  await expect(draft).toBeVisible();
  await page.evaluate(() => {
    const original = Storage.prototype.setItem;
    Storage.prototype.setItem = function (key, value) {
      if (key === "fitko-data-v1" && JSON.parse(value).draft === null) {
        throw new DOMException("Simulated full storage", "QuotaExceededError");
      }
      original.call(this, key, value);
    };
  });
  await page.getByRole("button", { name: "Uložit trénink" }).click();
  await expect(page.getByRole("alert")).toContainText("nepodařilo uložit");

  await page.reload();
  await expect(draft).toBeVisible();
  await page.getByRole("button", { name: "Uložit trénink" }).click();
  const history = page.getByText("Low Row s jednoručkami: 12.5 kg na ruku × 8");
  await expect(history).toHaveCount(1);

  await page.reload();
  await page.getByRole("button", { name: "Progres", exact: true }).click();
  await expect(history).toHaveCount(1);
});

test("import rejects an invalid backup and can restore the previous draft", async ({
  app,
  page,
}) => {
  await openControlled(page, app.url);
  await recordSet(page);
  await openSettings(page);

  const input = page.getByLabel("Importovat zálohu");
  const status = page.getByRole("status");
  await input.setInputFiles({
    name: "neplatna.json",
    mimeType: "application/json",
    buffer: Buffer.from("{}"),
  });
  await expect(status).toContainText("neplatný formát");
  await expect(
    page.getByRole("button", { name: "Obnovit předchozí stav" }),
  ).toHaveCount(0);

  page.on("dialog", (dialog) => dialog.accept());
  await input.setInputFiles({
    name: "synteticka.json",
    mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify({ workouts: [] })),
  });
  await expect(status).toContainText("Záloha obnovena");
  const today = page.getByRole("button", { name: "Dnes", exact: true });
  const resume = page.getByRole("button", { name: /Pokračovat v tréninku/ });
  await today.click();
  await expect(resume).toHaveCount(0);
  await openSettings(page);
  await page.getByRole("button", { name: "Obnovit předchozí stav" }).click();
  await today.click();
  await expect(resume).toBeVisible();
  await page.reload();
  await expect(
    page.getByText("12.5 kg na ruku × 8", { exact: true }),
  ).toBeVisible();
});

test("a new service worker waits for all open tabs and preserves a draft", async ({
  app,
  page,
  context,
}) => {
  await openControlled(page, app.url);
  await recordSet(page);
  const other = await context.newPage();
  await openControlled(other, app.url);

  app.publishUpdate();
  await page.evaluate(async () => {
    const registration = await navigator.serviceWorker.getRegistration();
    await registration!.update();
  });
  await page.waitForFunction(async () => {
    const registration = await navigator.serviceWorker.getRegistration();
    return registration?.waiting?.state === "installed";
  });
  await expect(
    page.getByText("Nová verze Fitka je připravená.", { exact: true }),
  ).toBeVisible();

  await page.close();
  await other.reload();
  await expect(other).toHaveTitle("Fitko");
  await other.close();

  // Observing activation from outside the worker scope avoids giving the old
  // worker a new controlled client before it has released its cache.
  const observer = await context.newPage();
  await observer.goto(new URL("/activation-probe", app.url).href);
  await expect
    .poll(() => observer.evaluate(() => caches.keys()))
    .toEqual(["fitko-shell-regression-update"]);
  await observer.close();

  const reopened = await context.newPage();
  await openControlled(reopened, app.url);

  await context.setOffline(true);
  await reopened.reload();
  await expect(reopened).toHaveTitle(updatedTitle);
  await expect(
    reopened.getByText("Nová verze Fitka je připravená.", { exact: true }),
  ).toHaveCount(0);
  await expect(
    reopened.getByText("12.5 kg na ruku × 8", { exact: true }),
  ).toBeVisible();
});

test("offline exercise cards show verified phases and their sources in the library and training plans", async ({
  app,
  page,
  context,
}) => {
  await openControlled(page, app.url);
  await context.setOffline(true);
  await page.reload();

  await page.getByRole("button", { name: "Více", exact: true }).click();
  await page.getByRole("button", { name: "Knihovna cviků" }).click();
  await page.getByRole("searchbox", { name: "Vyhledat cvik" }).fill("DREP");
  await page
    .locator("summary")
    .filter({ hasText: "Dřep s osou na zádech" })
    .click();
  await expect(
    page.getByRole("list", { name: "Fáze pohybu" }).getByRole("listitem"),
  ).toHaveCount(3);
  await expect(
    page.getByRole("region", { name: "Časté chyby a opravy" }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: "ACE · Dřep s osou na zádech" }),
  ).toHaveAttribute("href", /acefitness\.org/);

  await page
    .getByRole("searchbox", { name: "Vyhledat cvik" })
    .fill("bench press");
  const bench = page.locator("details.exercise-guide").filter({
    has: page.locator("summary").filter({ hasText: /^Bench press$/ }),
  });
  await bench.locator("summary").click();
  const illustrations = bench
    .getByRole("list", { name: "Fáze pohybu" })
    .getByRole("img");
  await expect(illustrations).toHaveCount(3);
  for (const illustration of await illustrations.all()) {
    await illustration.scrollIntoViewIfNeeded();
    await expect
      .poll(() =>
        illustration.evaluate((img: HTMLImageElement) => img.naturalWidth),
      )
      .toBe(1536);
  }
  await expect(
    bench.getByRole("link", { name: "Zvětšit fázi · Osa nad rameny" }),
  ).toHaveAttribute("href", /bench-phases-/);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    360,
  );

  await page.getByRole("button", { name: "Trénink", exact: true }).click();
  await page.getByText("Správa tréninkových plánů", {exact:true}).click();
  const mixedCard = page.locator(".plan-exercise").filter({
    has: page
      .locator(".plan-exercise-name")
      .filter({ hasText: "Roller / zvedání kolen ve visu" }),
  });
  await mixedCard.locator(".plan-exercise-name").click();
  await mixedCard
    .locator("summary")
    .filter({ hasText: /^Zvedání kolen ve visu$/ })
    .click();
  await expect(
    mixedCard.getByRole("list", { name: "Fáze pohybu" }).getByRole("listitem"),
  ).toHaveCount(3);
  await expect(
    mixedCard.getByRole("link", { name: /Swim England/ }),
  ).toBeVisible();
});

test("expanded exercise titles stay reachable while scrolling through a guide", async ({
  app,
  page,
}) => {
  async function scrollIntoGuide(row: Locator, header: Locator) {
    await row.evaluate((element) =>
      window.scrollBy(0, element.getBoundingClientRect().top + 140),
    );
    await expect.poll(async () => (await header.boundingBox())?.y).toBe(0);
    expect(
      await header.evaluate((element) => getComputedStyle(element).backgroundColor),
    ).not.toBe("rgba(0, 0, 0, 0)");
  }

  async function checkGuideEnd(row: Locator, header: Locator) {
    const height = (await header.boundingBox())!.height;
    await row.evaluate(
      (element, distance) =>
        window.scrollBy(0, element.getBoundingClientRect().bottom - distance),
      height / 2,
    );
    await expect
      .poll(async () => (await header.boundingBox())!.y)
      .toBeLessThan(0);
  }

  await openControlled(page, app.url);
  await page.getByRole("button", { name: "Více", exact: true }).click();
  await page.getByRole("button", { name: "Knihovna cviků" }).click();
  const libraryTitle = page
    .locator(".library-exercise > summary")
    .filter({ hasText: /^Bench press$/ });
  const libraryCard = libraryTitle.locator("..");
  await libraryTitle.click();
  await scrollIntoGuide(libraryCard, libraryTitle);
  await checkGuideEnd(libraryCard, libraryTitle);
  await scrollIntoGuide(libraryCard, libraryTitle);
  await libraryTitle.click();
  await expect(libraryCard).not.toHaveAttribute("open");
  await expect(libraryTitle).toBeInViewport();

  await page.getByRole("button", { name: "Trénink", exact: true }).click();
  await page.getByText("Správa tréninkových plánů", {exact:true}).click();
  const strengthPlan = page.locator(".plan-card").filter({
    has: page.getByRole("heading", { name: /^Trénink A/ }),
  });
  const swapButton = { name: "Vyměnit cvik Bench press", exact: true };
  const strengthRow = strengthPlan.locator(".plan-exercise").filter({
    has: page.getByRole("button", swapButton),
  });
  const swap = strengthRow.getByRole("button", swapButton);
  const strengthTitle = strengthRow.locator(".plan-exercise-name");
  const strengthHeader = strengthRow.locator(".plan-exercise-head");
  await strengthTitle.click();
  await scrollIntoGuide(strengthRow, strengthHeader);
  await checkGuideEnd(strengthRow, strengthHeader);
  await scrollIntoGuide(strengthRow, strengthHeader);
  await swap.click();
  const option = strengthRow
    .getByRole("region", { name: "Alternativy pro Bench press" })
    .getByRole("button")
    .first();
  await expect(option).toBeInViewport();
  await swap.click();
  await scrollIntoGuide(strengthRow, strengthHeader);
  await strengthTitle.click();
  await expect(strengthTitle).toHaveAttribute("aria-expanded", "false");
  await expect(strengthTitle).toBeInViewport();

  const timedPlan = page.locator(".timed-plan").filter({
    has: page.getByText("HIIT s kettlebellem", { exact: true }),
  });
  await timedPlan.locator(":scope > summary").click();
  const timedRow = timedPlan.locator(".plan-exercise").first();
  const timedTitle = timedRow.locator(".plan-exercise-name");
  await timedTitle.click();
  await scrollIntoGuide(timedRow, timedRow.locator(".plan-exercise-head"));
  await expect(timedTitle).toHaveAttribute("aria-expanded", "true");
  await timedTitle.focus();
  await expect(timedTitle).toBeFocused();
  await timedTitle.press("Enter");
  await expect(timedTitle).toHaveAttribute("aria-expanded", "false");
  await expect(timedTitle).toBeInViewport();
});

test("reads a Czech report image offline, reviews data and builds a deduplicated trend", async ({
  app,
  page,
  context,
}) => {
  test.setTimeout(60000);
  await page.clock.setFixedTime(new Date("2026-04-22T13:00:00+02:00"));
  await openControlled(page, app.url);
  const png = await page.evaluate(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 812;
    canvas.height = 1280;
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, 812, 1280);
    const line = (
      text: string,
      x: number,
      y: number,
      size = 16,
      color = "#111",
    ) => {
      ctx.fillStyle = color;
      ctx.font = `${size}px sans-serif`;
      ctx.fillText(text, x, y);
    };
    ctx.fillStyle = "#b71b48";
    ctx.fillRect(0, 0, 812, 88);
    line("Zpráva o analýze tělesného složení", 20, 52, 34, "#fff");
    line("synteticky@example.invalid", 20, 110);
    line("2026/04/06 08:23", 612, 110);
    line("Analýza složení těla", 17, 151, 21);
    ctx.fillStyle = "#e0e0e0";
    ctx.fillRect(16, 166, 455, 30);
    line("Měření", 213, 187);
    line("Normální rozmezí", 333, 187);
    const rows = [
      ["Hmotnost(kg)", "68.3", "55.9 – 75.7"],
      ["Tuk(%)", "21.4", "10.0 – 20.0"],
      ["Anorganické soli(%)", "4.1", "4.3 – 5.3"],
      ["Bílkoviny(%)", "15.2", "14.0 – 18.3"],
      ["Voda(%)", "55.7", "54.4 – 66.8"],
      ["Svaly(%)", "72.8", "70.2 – 86.0"],
      ["Kosterní svalstvo(%)", "38.4", "38.1 – 47.0"],
    ];
    rows.forEach(([label, value, norm], index) => {
      const y = 212 + index * 22;
      if (index % 2 === 0) {
        ctx.fillStyle = "#eee";
        ctx.fillRect(15, y - 16, 455, 21);
      }
      line(label, 21, y);
      line(value, 222, y);
      line("Standard", 270, y, 13);
      line(norm, 363, y, 13);
    });
    line("Hodnocení obezity", 538, 475, 20);
    line("Hmotnost tuku (kg)", 21, 456);
    line("14.6", 249, 438);
    line("BMI", 552, 515);
    line("23.6", 722, 515);
    line("Další ukazatele", 538, 755, 20);
    line("Podkožní tuk(%)", 548, 792);
    line("17.1", 726, 792);
    line("BMR(kcal)", 548, 827);
    line("1405", 722, 827);
    line("Beztuková hmotnost(kg)", 548, 862, 14);
    line("53.7", 728, 862);
    line("SMI(kg/m²)", 548, 896);
    line("7.4", 728, 896);
    return canvas.toDataURL("image/png").split(",")[1];
  });
  await context.setOffline(true);
  await page.reload();
  await page.getByRole("button", { name: "Progres", exact: true }).click();
  const importer = page.locator(".body-report-import");
  const input = importer.getByLabel("Načíst report tělesného složení");
  const imported = async () => {
    await expect(
      importer.getByRole("heading", { name: "Kontrola importu" }),
    ).toBeVisible({ timeout: 25000 });
  };
  await input.setInputFiles({
    name: "synteticky-report.png",
    mimeType: "image/png",
    buffer: Buffer.from(png, "base64"),
  });
  await imported();
  await expect(importer.getByLabel("Datum měření")).toHaveValue("2026-04-06");
  await expect(importer.getByLabel("Čas měření")).toHaveValue("08:23");
  await expect(importer.getByLabel(/Hmotnost \(kg\)/i).first()).toHaveValue(
    "68.3",
  );
  await expect(importer.getByLabel(/Tělesný tuk/)).toHaveValue("21.4");
  await expect(importer.getByLabel(/Tuková hmota/)).toHaveValue("14.6");
  await expect(importer.getByLabel(/Kosterní svalstvo/)).toHaveValue("38.4");
  await importer.getByRole("button", { name: "Uložit import" }).click();
  await expect(importer.getByRole("status")).toHaveText("Přidáno 1");
  await input.setInputFiles({
    name: "synth.csv",
    mimeType: "text/csv",
    buffer: Buffer.from(
      "datum;cas;hmotnost_kg;tuk_pct\n2026-04-06;08:23;68,3;21,4\n2026-04-20;08:30;67,9;20,8",
    ),
  });
  await imported();
  await importer.getByRole("button", { name: "Uložit import" }).click();
  await expect(importer.getByRole("status")).toHaveText(
    "Přidáno 1 · Duplikáty přeskočeny 1",
  );
  await page.getByLabel("Metrika těla", { exact: true }).selectOption("fat");
  await expect(page.getByText(/Změna -0,6 p\. b\..*2 měření/)).toBeVisible();
  await page.reload();
  await page.getByRole("button", { name: "Progres", exact: true }).click();
  await expect(page.getByText(/Poslední měření 67,9 kg/)).toBeVisible();
  const raw = await page.evaluate(() => localStorage.getItem("fitko-data-v1"));
  expect(raw).not.toContain("example.invalid");
  expect(raw).not.toContain("synteticky-report.png");
});

test("a plan exercise highlights independently of its alternatives and keeps snapshots", async ({
  app,
  page,
}) => {
  const old = {
    id: "first",
    name: "Bench press",
    exerciseId: "bench",
    sets: 3,
    reps: "6–8",
    targetWeight: 25,
    targetUnit: "total",
  };
  const second = {
    id: "second",
    name: "Dřep s osou na zádech",
    exerciseId: "squat",
    sets: 2,
    reps: "6–8",
  };
  const workout = {
    id: "fixture-strength",
    name: "Zkušební pár cviků",
    exercises: [second, old],
  };
  await page.addInitScript(
    ({ old, workout }) => {
      const key = "fitko-data-v1";
      if (localStorage.getItem(key)) return;
      localStorage.setItem(
        key,
        JSON.stringify({
          workouts: [workout],
          sessions: [
            {
              id: "logged",
              workoutId: workout.id,
              workoutSnapshot: workout,
              date: "2026-04-05",
              note: "",
              logs: {},
            },
          ],
          draft: {
            id: "draft",
            workout,
            date: "2026-04-06",
            note: "",
            logs: {},
          },
          variantPicks: [
            { planId: workout.id, position: old.id, key: "db-flat-press" },
          ],
        }),
      );
    },
    { old, workout },
  );
  await openControlled(page, app.url);
  const plan = page.locator(".plan-card").filter({
    has: page.getByRole("heading", { name: workout.name, exact: true }),
  });
  await page.getByRole("button", { name: "Trénink", exact: true }).click();
  await page.getByText("Správa tréninkových plánů", {exact:true}).click();
  const chosen = plan.locator(".plan-exercise").last();
  const prior = plan.locator(".plan-exercise").first();
  const openGuide = chosen.locator(".plan-exercise-name");
  await chosen.getByText("Bench press", { exact: true }).click();
  await expect(openGuide).toHaveAttribute("aria-expanded", "true");
  expect(
    await chosen.evaluate(
      (element) => getComputedStyle(element).backgroundColor,
    ),
  ).not.toBe(
    await prior.evaluate(
      (element) => getComputedStyle(element).backgroundColor,
    ),
  );
  expect(
    await chosen.evaluate((element) => getComputedStyle(element).boxShadow),
  ).not.toBe("none");
  const previousGuide = prior.locator(".plan-exercise-name");
  await previousGuide.click();
  await expect(previousGuide).toHaveAttribute("aria-expanded", "true");
  await expect(openGuide).toHaveAttribute("aria-expanded", "false");
  await chosen.getByText("Bench press", { exact: true }).click();
  await expect(openGuide).toHaveAttribute("aria-expanded", "true");
  await expect(previousGuide).toHaveAttribute("aria-expanded", "false");
  const swap = chosen.getByRole("button", { name: "Vyměnit cvik Bench press" });
  await swap.focus();
  await swap.press("Enter");
  const options = chosen.getByRole("region", {
    name: "Alternativy pro Bench press",
  });
  await expect(options).toBeVisible();
  expect((await options.boundingBox())!.y).toBeLessThan(
    (await chosen.locator(".plan-exercise-content").boundingBox())!.y,
  );
  await expect(openGuide).toHaveAttribute("aria-expanded", "true");
  await swap.press("Escape");
  await expect(options).toBeHidden();
  await expect(swap).toBeFocused();
  await swap.click();
  await options
    .getByRole("button", { name: /Tlaky jednoruček vleže na zemi/ })
    .click();
  await expect(
    chosen.getByText(/Tlaky jednoruček vleže na zemi/),
  ).toBeVisible();
  await expect(chosen.getByText("Cílová zátěž", { exact: false })).toHaveCount(
    0,
  );
  await page.reload();
  await page.getByRole("button", { name: "Trénink", exact: true }).click();
  await page.getByText("Správa tréninkových plánů", {exact:true}).click();
  await expect(
    chosen.getByRole("button", {
      name: /Vyměnit cvik Tlaky jednoruček vleže na zemi/,
    }),
  ).toBeVisible();
  const persisted = await page.evaluate(() =>
    JSON.parse(localStorage.getItem("fitko-data-v1")!),
  );
  expect(persisted.workouts[0].exercises[1].exerciseId).toBe("db-floor-press");
  expect(persisted.draft.workout.exercises[1].exerciseId).toBe("bench");
  expect(persisted.sessions[0].workoutSnapshot.exercises[1].exerciseId).toBe(
    "bench",
  );
  expect(persisted.variantPicks).toEqual([]);
});

test("timed exercise replacement can restore the original after reopening Fitko", async ({
  app,
  page,
}) => {
  await openControlled(page, app.url);
  await page.getByRole("button", { name: "Trénink", exact: true }).click();
  await page.getByText("Správa tréninkových plánů", {exact:true}).click();
  const plan = page
    .locator(".timed-plan")
    .filter({ has: page.getByText("HIIT s kettlebellem", { exact: true }) });
  await plan.locator(":scope > summary").click();
  await plan.getByRole("button", { name: "Zahájit HIIT" }).click();
  await expect(page.getByRole("heading", { name: "Rozcvičení" })).toBeVisible();
  await page.getByRole("button", { name: "Trénink", exact: true }).click();
  await page.getByText("Správa tréninkových plánů", {exact:true}).click();
  await plan.locator(":scope > summary").click();
  const first = plan.locator(".plan-exercise").first();
  await first
    .getByRole("button", { name: "Vyměnit cvik Kettlebell swing" })
    .click();
  await expect(first.locator(".plan-exercise-name")).toHaveAttribute(
    "aria-expanded",
    "false",
  );
  await first
    .getByRole("button", { name: /^Pomalý předklon v kyčlích/ })
    .click();
  await expect(first.locator(".plan-exercise-name")).toContainText(
    "Pomalý předklon v kyčlích",
  );
  await expect(first.locator(".plan-exercise-name")).toContainText("20 s");
  const stored = await page.evaluate(() =>
    JSON.parse(localStorage.getItem("fitko-data-v1")!),
  );
  expect(
    stored.timedPlans.find((item: { id: string }) => item.id === "timed-hiit")
      .steps[1].exerciseId,
  ).toBe("bodyweight-hip-hinge");
  expect(stored.timedDraft.steps[1].exerciseId).toBe("kb-swing");
  const timedGuide = first.locator(".plan-exercise-name");
  await timedGuide.click();
  await expect(timedGuide).toHaveAttribute("aria-expanded", "true");
  await page.locator(".plan-card .plan-exercise-name").first().click();
  await expect(timedGuide).toHaveAttribute("aria-expanded", "false");

  await page.reload();
  await page.getByRole("button", { name: "Trénink", exact: true }).click();
  await page.getByText("Správa tréninkových plánů", {exact:true}).click();
  await plan.locator(":scope > summary").click();
  await first
    .getByRole("button", { name: "Vyměnit cvik Pomalý předklon v kyčlích" })
    .click();
  const original = first.getByRole("button", {
    name: /^Kettlebell swing Původní cvik/,
  });
  await expect(original).toBeVisible();
  await original.click();
  await expect(timedGuide).toContainText("Kettlebell swing");
  await expect(timedGuide).toContainText("20 s");
  const restored = await page.evaluate(() =>
    JSON.parse(localStorage.getItem("fitko-data-v1")!),
  );
  const restoredStep = restored.timedPlans.find(
    (item: { id: string }) => item.id === "timed-hiit",
  ).steps[1];
  expect(restoredStep).toMatchObject({
    exerciseId: "kb-swing",
    seconds: 20,
    round: 1,
  });
  expect(restoredStep.instruction).toBe(stored.timedDraft.steps[1].instruction);
  expect(restored.timedDraft).toEqual(stored.timedDraft);
});

 test("compact launcher exposes both migrated variants and starts the selected one",async({app,page})=>{
 await openControlled(page,app.url);
 await importNamedPlan(page,"BH Reset",["15 min","5 min"]);
 await page.getByRole("button",{name:"BH Reset",exact:true}).click();
 await expect(page.getByRole("button",{name:"15 min",exact:true})).toBeVisible();
 await expect(page.getByRole("button",{name:"5 min",exact:true})).toBeVisible();
 await page.getByRole("button",{name:"5 min",exact:true}).click();
 await expect(page.getByRole("heading",{name:"BH Reset · 5 min",exact:true})).toBeVisible();
});


async function portableFixture(){
 const icon=Uint8Array.from(Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=","base64"));
 const hash=await sha256(icon);
 const manifest={format:"fitko-package",version:"2.0.0",packageId:"12345678-1234-4234-8234-123456789abc",revision:1,locale:"cs-CZ",requiredFeatures:["timed","manual"],optionalFeatures:[],plan:{id:"test",name:"E2E přenosný plán",sport:"general",category:"general",scheduleMode:"one-off",iconAssetId:"icon",description:"Test přenositelnosti",goals:[],equipment:[],safetyNotes:[],variants:[{id:"v",name:"Krátká varianta",blocks:[{id:"b",type:"timed",title:"Testovací interval",phase:"work",durationSec:10,exerciseId:"ex"},{id:"m",type:"manual",title:"Testovací úkol",phase:"cooldown",instruction:"Potvrď úkol"}]}]},exercises:[{id:"ex",name:"Testovací cvik",instruction:"Testovací popis",equipment:[],technique:[{assetId:"tech",caption:"Testovací snímek",alt:"Ukázka cviku"}],safetyNotes:[]}],assets:[{id:"icon",path:"assets/icon.png",mime:"image/png",bytes:icon.length,sha256:hash,role:"icon",alt:"Ikona",width:1,height:1},{id:"tech",path:"assets/tech.png",mime:"image/png",bytes:icon.length,sha256:hash,role:"technique",alt:"Ukázka cviku",width:1,height:1}]};
 return Buffer.from(await encodeFitkoV2(manifest,new Map([["assets/icon.png",icon],["assets/tech.png",icon]])));
}
async function importPortable(page:Page,management:Locator){
 await management.getByLabel("Importovat balíček (.fitko)",{exact:true}).setInputFiles({name:"test.fitko",mimeType:"application/zip",buffer:await portableFixture()});
 try{await management.getByRole("button",{name:"Potvrdit import",exact:true}).click({timeout:15000});await expect(page.locator(".training-tile").filter({hasText:"E2E přenosný plán"})).toHaveCount(1,{timeout:15000});}catch(e){const details=await management.innerText().catch(()=>"");throw new Error("Import FITKO 2.0 neproběhl: "+details+"\n"+String(e));}
}
async function importNamedPlan(page:Page,name:string,variants:string[]){
 const management=await openPortableManagement(page);
 const decoded=await decodeFitkoV2(new Uint8Array(await portableFixture()));
 const m=decoded.manifest;m.plan.name=name;m.plan.scheduleMode="regular";
 m.plan.variants=variants.map((v,i)=>({id:"variant-"+i,name:v,blocks:m.plan.variants[0].blocks.map((b:any,j:number)=>({...b,id:"block-"+i+"-"+j}))}));
 await management.getByLabel("Importovat balíček (.fitko)",{exact:true}).setInputFiles({name:"plan.fitko",mimeType:"application/zip",buffer:Buffer.from(await encodeFitkoV2(m,decoded.entries))});
 await management.getByRole("button",{name:"Potvrdit import",exact:true}).click();
 await expect(page.locator(".training-tile").filter({hasText:name})).toHaveCount(1);
}
async function openPortableManagement(page:Page){
 await page.getByRole("button",{name:"Trénink",exact:true}).click();
 const management=page.locator("details.training-management");
 if(!(await management.evaluate((e:HTMLDetailsElement)=>e.open)))await management.locator(":scope > summary").click();
 return page.locator("section.panel").filter({has:page.getByRole("heading",{name:"Tréninkové plány",exact:true})}).filter({has:page.getByLabel("Importovat balíček (.fitko)",{exact:true})}).last();
}
test("portable plan import, revision, export, offline resume, completion and full backup round trip",async({app,page,context})=>{
 test.setTimeout(120000);
 page.on("dialog",d=>d.accept());
 await openControlled(page,app.url);
 let management=await openPortableManagement(page);
 await importPortable(page,management);
 await expect(page.locator(".training-tile").filter({hasText:"E2E přenosný plán"})).toHaveCount(1);
 await management.getByText("E2E přenosný plán · nárazový",{exact:true}).click();
 await management.getByRole("button",{name:"Upravit plán",exact:true}).click();
 await expect(page.getByRole("heading",{name:"Upravit přenosný plán"})).toBeVisible();
 await page.getByLabel("Název",{exact:true}).fill("E2E upravený plán");
 await page.getByLabel("Zařazení",{exact:true}).selectOption("regular");
 await page.getByRole("button",{name:"Uložit plán",exact:true}).click();
 await expect(page.locator(".training-tile").filter({hasText:"E2E upravený plán"})).toHaveCount(1);
 management=await openPortableManagement(page);
 await management.getByText("E2E upravený plán · pravidelný",{exact:true}).click();
 const exported=page.waitForEvent("download");
 await management.getByRole("button",{name:"Exportovat plán",exact:true}).click();
 const download=await exported;
 const decoded=await decodeFitkoV2(new Uint8Array(await readFile((await download.path())!)));
 expect(decoded.manifest.revision).toBe(2);
 expect(decoded.manifest.plan.name).toBe("E2E upravený plán");
 expect(decoded.entries.has("assets/tech.png")).toBe(true);
 await page.locator(".training-tile").filter({hasText:"E2E upravený plán"}).click();
 await page.getByRole("button",{name:"Zahájit trénink",exact:true}).click();
 await expect(page.getByRole("timer")).toHaveText("0:10");
 await page.getByText("Technika provedení",{exact:true}).click();
 await expect(page.getByAltText("Ukázka cviku")).toBeVisible();
 await page.getByRole("button",{name:"Potvrdit a pokračovat",exact:true}).click();
 await expect(page.getByRole("heading",{name:"Testovací úkol",exact:true})).toBeVisible();
 await context.setOffline(true);
 await page.reload();
 await page.getByRole("button",{name:"Trénink",exact:true}).click();
 await page.getByRole("button",{name:"Pokračovat v přenosném tréninku",exact:true}).click();
 await expect(page.getByRole("heading",{name:"Testovací úkol",exact:true})).toBeVisible();
 await page.getByRole("button",{name:"Potvrdit a pokračovat",exact:true}).click();
 await page.getByLabel("Skutečná délka tréninku (min)",{exact:true}).fill("15");
 await expect(page.getByLabel("Skutečná délka tréninku (min)",{exact:true})).toBeEnabled();
 await page.getByLabel("RPE",{exact:true}).fill("6");
 await page.getByRole("button",{name:"Uložit trénink",exact:true}).click();
 await expect(page.locator(".training-tile").filter({hasText:"E2E upravený plán"})).toBeVisible();
 await page.getByRole("button",{name:"Progres",exact:true}).click();
 await page.getByText(/E2E upravený plán · /).click();
 await expect(page.getByText(/15 min · RPE 6 · Zátěž 90/)).toBeVisible();
 await openSettings(page);
 const backupEvent=page.waitForEvent("download");
 await page.getByRole("button",{name:"Exportovat úplnou zálohu",exact:true}).click();
 const backup=await backupEvent;
 const raw=await readFile((await backup.path())!);
 const json=JSON.parse(raw.toString());
 expect(json.packages).toHaveLength(1);
 expect(json.runs).toHaveLength(1);
 expect(Object.keys(json.archives)).toHaveLength(1);
 management=await openPortableManagement(page);
 await management.getByText("E2E upravený plán · pravidelný",{exact:true}).click();
 await management.getByRole("button",{name:"Odstranit",exact:true}).click();
 await expect(page.locator(".training-tile").filter({hasText:"E2E upravený plán"})).toHaveCount(0);
 await openSettings(page);
 await page.getByLabel("Importovat úplnou zálohu",{exact:true}).setInputFiles({name:"backup.json",mimeType:"application/json",buffer:raw});
 await expect(page.getByText("Úplná záloha obnovena. Rozpracované časovače jsou pozastavené ve stavu zálohy.",{exact:true})).toBeVisible();
 await page.getByRole("button",{name:"Trénink",exact:true}).click();
 await expect(page.locator(".training-tile").filter({hasText:"E2E upravený plán"})).toHaveCount(1);
 await page.getByRole("button",{name:"Progres",exact:true}).click();
 await expect(page.getByText(/E2E upravený plán · /)).toHaveCount(1);
});
test("portable stale draft cannot overwrite newer progress from another browser tab",async({app,page,context})=>{
 test.setTimeout(90000);
 page.on("dialog",d=>d.accept());
 await openControlled(page,app.url);
 const management=await openPortableManagement(page);
 await importPortable(page,management);
 await page.locator(".training-tile").filter({hasText:"E2E přenosný plán"}).click();
 await page.getByRole("button",{name:"Zahájit trénink",exact:true}).click();
 await expect(page.getByRole("timer")).toHaveText("0:10");
 const second=await context.newPage();
 second.on("dialog",d=>d.accept());
 await openControlled(second,app.url);
 await second.getByRole("button",{name:"Trénink",exact:true}).click();
 await second.getByRole("button",{name:"Pokračovat v přenosném tréninku",exact:true}).click();
 await expect(second.getByRole("timer")).toHaveText("0:10");
 await page.getByRole("button",{name:"Potvrdit a pokračovat",exact:true}).click();
 await expect(page.getByRole("heading",{name:"Testovací úkol",exact:true})).toBeVisible();
 await second.getByRole("button",{name:"Zrušit trénink",exact:true}).click();
 await expect(second.getByText("Trénink byl změněn v jiné kartě. Otevři jej znovu.",{exact:true})).toBeVisible();
 await page.getByRole("button",{name:"Potvrdit a pokračovat",exact:true}).click();
 await page.getByRole("button",{name:"Uložit trénink",exact:true}).click();
 await expect(page.locator(".training-tile").filter({hasText:"E2E přenosný plán"})).toBeVisible();
 await second.getByRole("button",{name:"Potvrdit a pokračovat",exact:true}).click();
 await expect(second.getByText("Trénink byl změněn v jiné kartě. Otevři jej znovu.",{exact:true})).toBeVisible();
 await second.close();
});


test("failed full restore rolls back portable records and preserves previous complete recovery",async({app,page})=>{
 test.setTimeout(90000);
 page.on("dialog",d=>d.accept());
 await openControlled(page,app.url);
 await openSettings(page);
 const backupEvent=page.waitForEvent("download");
 await page.getByRole("button",{name:"Exportovat úplnou zálohu",exact:true}).click();
 const raw=await readFile((await (await backupEvent).path())!);
 const management=await openPortableManagement(page);
 await importPortable(page,management);
 await expect(page.locator(".training-tile").filter({hasText:"E2E přenosný plán"})).toHaveCount(1);
 await openSettings(page);
 await page.evaluate(()=>{const original=Storage.prototype.setItem;Storage.prototype.setItem=function(key,value){if(key==="fitko-data-v1")throw new DOMException("Simulated storage error","QuotaExceededError");return original.call(this,key,value);};});
 await page.getByLabel("Importovat úplnou zálohu",{exact:true}).setInputFiles({name:"backup.json",mimeType:"application/json",buffer:raw});
 await expect(page.getByText("Původní úložiště nepřijalo obnovu",{exact:true})).toBeVisible();
 await expect(page.getByRole("button",{name:"Stáhnout předchozí úplný stav",exact:true})).toBeVisible();
 await page.reload();
 await page.getByRole("button",{name:"Trénink",exact:true}).click();
 await expect(page.locator(".training-tile").filter({hasText:"E2E přenosný plán"})).toHaveCount(1);
 await expect(page.getByRole("button",{name:"Zkontrolovat obnovu zálohy",exact:true})).toHaveCount(0);
});

test("interrupted restore is detected after restart and recovery is available from Today",async({app,page})=>{
 test.setTimeout(90000);
 page.on("dialog",d=>d.accept());
 await openControlled(page,app.url);
 const management=await openPortableManagement(page);
 await importPortable(page,management);
 await expect(page.locator(".training-tile").filter({hasText:"E2E přenosný plán"})).toHaveCount(1);
 // Model the durable boundary after the portable transaction, before legacy storage is replaced.
 await page.evaluate(async()=>{const r=indexedDB.open("fitko-portable-packages",3);const db=await new Promise<IDBDatabase>((resolve,reject)=>{r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});try{await new Promise<void>((resolve,reject)=>{const tx=db.transaction(["packages","runs","recovery"],"readwrite"),p=tx.objectStore("packages"),q=p.getAll();q.onsuccess=()=>{tx.objectStore("recovery").put({packages:q.result,runs:[],data:{planFormat:2,workouts:[],sessions:[],measurements:[],events:[],health:[],nutrition:[]},createdAt:Date.now()},"previous");tx.objectStore("recovery").put(true,"pending");p.clear();};tx.oncomplete=()=>resolve();tx.onabort=()=>reject(tx.error);});}finally{db.close();}});
 await page.reload();
 await page.getByRole("button",{name:"Zkontrolovat obnovu zálohy",exact:true}).click();
 await expect(page.getByText(/Předchozí obnova mohla být přerušena/)).toBeVisible();
 const pendingManagement=await openPortableManagement(page);
 await pendingManagement.getByLabel("Importovat balíček (.fitko)",{exact:true}).setInputFiles({name:"during-restore.fitko",mimeType:"application/zip",buffer:await portableFixture()});
 await pendingManagement.getByRole("button",{name:"Potvrdit import",exact:true}).click();
 await expect(pendingManagement.getByText("Nejprve dokonči nebo vyřeš přerušenou obnovu zálohy v Nastavení.",{exact:true})).toBeVisible();
 await expect(page.locator(".training-tile").filter({hasText:"E2E přenosný plán"})).toHaveCount(0);
 await openSettings(page);
 await page.getByRole("button",{name:"Obnovit předchozí úplný stav",exact:true}).click();
 await expect(page.getByText("Předchozí úplný stav obnoven.",{exact:true})).toBeVisible();
 await page.getByRole("button",{name:"Trénink",exact:true}).click();
 await expect(page.locator(".training-tile").filter({hasText:"E2E přenosný plán"})).toHaveCount(1);
 await expect(page.getByRole("button",{name:"Zkontrolovat obnovu zálohy",exact:true})).toHaveCount(0);
});

 test("built-in strength plan can be converted into a portable archive with actual technique media",async({app,page})=>{
 test.setTimeout(90000);
 await openControlled(page,app.url);
 const management=await openPortableManagement(page);
 await management.getByText("Převést původní plán do FITKO 2.0",{exact:true}).click();
 await management.getByRole("button",{name:/^Trénink A.*vytvořit kopii$/}).first().click();
 await expect(management.getByText(/^Převedeno: Trénink A/)).toBeVisible({timeout:45000});
 const copied=management.locator(".portable-plan-entry").filter({hasText:/^Trénink A/});
 await expect(copied.locator(":scope > summary")).toContainText("· pravidelný");
 await copied.locator(":scope > summary").click();
 const event=page.waitForEvent("download");
 await copied.getByRole("button",{name:"Exportovat plán",exact:true}).click();
 const decoded=await decodeFitkoV2(new Uint8Array(await readFile((await (await event).path())!)));
 expect(decoded.manifest.plan.scheduleMode).toBe("regular");
 expect(decoded.manifest.exercises.length).toBeGreaterThan(0);
 expect(decoded.manifest.assets.some((a:{role:string})=>a.role==="technique")).toBe(true);
 expect(decoded.manifest.plan.variants[0].blocks.length).toBeGreaterThan(0);
 });

test("create a new portable plan without importing and cancel an unsaved draft",async({app,page})=>{
 await openControlled(page,app.url);
 const management=await openPortableManagement(page);
 await management.getByRole("button",{name:"Nový plán",exact:true}).click();
 await expect(page.getByRole("heading",{name:"Nový přenosný plán",exact:true})).toBeVisible();
 await page.getByLabel("Název",{exact:true}).fill("Vlastní plán E2E");
 await page.getByRole("button",{name:"Uložit plán",exact:true}).click();
 await expect(page.locator(".training-tile").filter({hasText:"Vlastní plán E2E"})).toHaveCount(1);
 const management2=await openPortableManagement(page);
 await management2.getByRole("button",{name:"Nový plán",exact:true}).click();
 await expect(page.getByRole("heading",{name:"Nový přenosný plán",exact:true})).toBeVisible();
 page.once("dialog",d=>d.accept());
 await page.getByRole("button",{name:"Zrušit",exact:true}).click();
 await expect(page.locator(".training-tile").filter({hasText:"Nový trénink"})).toHaveCount(0);
});

test("obsolete standalone JSON plans are rejected without changing local plans",async({app,page})=>{
 await openControlled(page,app.url);const management=await openPortableManagement(page);
 const old={format:"fitko-plan",version:1,type:"timed",plan:{id:"old-test",name:"Starší plán E2E",kind:"mobility",steps:[{title:"Zklidnění",instruction:"Klidně dýchej",seconds:30,phase:"work"}]}};
 await management.getByLabel("Importovat balíček (.fitko)",{exact:true}).setInputFiles({name:"old.fitko",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(old))});
 await expect(management.getByRole("button",{name:"Potvrdit import",exact:true})).toHaveCount(0);
 await expect(page.locator(".training-tile")).toHaveCount(0);
});

test("recurring portable workout starts from calendar and completes exactly one occurrence",async({app,page})=>{
 test.setTimeout(90000);
 await page.clock.setFixedTime(new Date("2026-04-06T12:00:00+02:00"));
 await openControlled(page,app.url);
 const management=await openPortableManagement(page);
 await importPortable(page,management);
 await page.getByRole("button",{name:"Kalendář",exact:true}).click();
 await page.getByRole("button",{name:"Nová aktivita",exact:true}).click();
 const choice=page.getByLabel("Přenosný trénink FITKO 2.0",{exact:true});
 await choice.selectOption({label:"E2E přenosný plán · Krátká varianta"});
 await page.getByLabel("Opakování",{exact:true}).selectOption("weekly");
 await page.getByLabel("Plánované minuty",{exact:true}).fill("15");
 await page.getByRole("button",{name:"Uložit plán aktivity",exact:true}).click();
 const entries=page.locator(".history-card").filter({hasText:"E2E přenosný plán · Krátká varianta"});
 await expect(entries).toHaveCount(12);
 await entries.first().getByRole("button",{name:"Zahájit přenosný trénink",exact:true}).click();
 await page.getByRole("button",{name:"Zahájit trénink",exact:true}).click();
 await page.getByRole("button",{name:"Potvrdit a pokračovat",exact:true}).click();
 await page.getByRole("button",{name:"Potvrdit a pokračovat",exact:true}).click();
 await page.getByLabel("Skutečná délka tréninku (min)",{exact:true}).fill("15");
 await page.getByLabel("RPE",{exact:true}).fill("6");
 await page.getByRole("button",{name:"Uložit trénink",exact:true}).click();
 await page.getByRole("button",{name:"Kalendář",exact:true}).click();
 await expect(entries).toHaveCount(11);
 await expect(entries.getByRole("button",{name:"Zahájit přenosný trénink",exact:true})).toHaveCount(0);
 await page.getByRole("button",{name:"Progres",exact:true}).click();
 const history=page.locator("article.panel").filter({has:page.getByRole("heading",{name:"Historie přenosných tréninků",exact:true})});
 await expect(history.getByText(/^E2E přenosný plán · /)).toHaveCount(1);
 await expect(page.locator("article.panel").filter({has:page.getByRole("heading",{name:"Historie sportovních aktivit",exact:true})}).getByText("E2E přenosný plán · Krátká varianta",{exact:true})).toHaveCount(0);
});

test("restoring an unchanged backup invalidates an editor opened in a different tab",async({app,page,context})=>{
 test.setTimeout(90000);
 page.on("dialog",d=>d.accept());
 await openControlled(page,app.url);
 const management=await openPortableManagement(page);
 await importPortable(page,management);
 await openSettings(page);
 const event=page.waitForEvent("download");
 await page.getByRole("button",{name:"Exportovat úplnou zálohu",exact:true}).click();
 const raw=await readFile((await (await event).path())!);
 const other=await context.newPage();
 try{
 await openControlled(other,app.url);
 const otherManagement=await openPortableManagement(other);
 await otherManagement.getByText("E2E přenosný plán · nárazový",{exact:true}).click();
 await otherManagement.getByRole("button",{name:"Upravit plán",exact:true}).click();
 await other.getByLabel("Název",{exact:true}).fill("Stará otevřená revize");
 await page.getByLabel("Importovat úplnou zálohu",{exact:true}).setInputFiles({name:"backup.json",mimeType:"application/json",buffer:raw});
 await expect(page.getByText("Úplná záloha obnovena. Rozpracované časovače jsou pozastavené ve stavu zálohy.",{exact:true})).toBeVisible();
 await other.getByRole("button",{name:"Uložit plán",exact:true}).click();
 await expect(other.getByRole("alert").filter({hasText:"Plán byl mezitím změněn; otevři editor znovu."})).toBeVisible();
 await page.getByRole("button",{name:"Trénink",exact:true}).click();
 await expect(page.locator(".training-tile").filter({hasText:"E2E přenosný plán"})).toHaveCount(1);
 await expect(page.locator(".training-tile").filter({hasText:"Stará otevřená revize"})).toHaveCount(0);
 }finally{await other.close();}
});

test("audited exercise guide keeps instructions and shows nonblocking consultation advice",async({app,page})=>{
 await openControlled(page,app.url);
 await page.getByRole("button",{name:"Více",exact:true}).click();
 await page.getByRole("button",{name:"Knihovna cviků"}).click();
 const title=page.locator(".library-exercise > summary").filter({hasText:/Vnitřní rotace ramene s gumou/});
 await title.click();
 const card=title.locator("..");
 await expect(card.getByText(/Ilustrace se dočasně nezobrazuje/)).toBeVisible();
 await expect(card.getByText("Správnost provedení tohoto cviku je vhodné konzultovat s odborníkem.",{exact:true})).toBeVisible();
 await expect(card.getByRole("list",{name:"Fáze pohybu",exact:true})).toBeVisible();
 await expect(card.locator(".technique-frame")).toHaveCount(0);
 await page.getByRole("button",{name:"Trénink",exact:true}).click();
 await expect(page.locator(".training-tile").filter({hasText:/Trénink A/})).toBeEnabled();
});

test("selecting Footwork Reset never silently resumes BH Reset; cancellation preserves the draft",async({app,page})=>{
 await openControlled(page,app.url);
 await importNamedPlan(page,"BH Reset",["15 min","5 min"]);
 await importNamedPlan(page,"Footwork Reset",["20 min","5 min"]);
 await page.getByRole("button",{name:"BH Reset",exact:true}).click();
 await page.getByRole("button",{name:"5 min",exact:true}).click();
 await expect(page.getByRole("heading",{name:"BH Reset · 5 min",exact:true})).toBeVisible();
 await page.getByRole("button",{name:"Zpět (uloženo)",exact:true}).click();
 await page.getByRole("button",{name:"Footwork Reset",exact:true}).click();
 let dialogMessage="";
 page.once("dialog",d=>{dialogMessage=d.message();return d.dismiss();});
 await page.getByRole("button",{name:"5 min",exact:true}).click();
 await expect(page.locator(".toast")).toContainText("Rozpracovaný trénink zůstává uložený.");
 expect(dialogMessage).toContain("BH Reset · 5 min");expect(dialogMessage).toContain("Footwork Reset · 5 min");
 await page.getByRole("button",{name:"Pokračovat v přenosném tréninku",exact:true}).click();
 await expect(page.getByRole("heading",{name:"BH Reset · 5 min",exact:true})).toBeVisible();
 await page.getByRole("button",{name:"Zpět (uloženo)",exact:true}).click();
 await page.getByRole("button",{name:"Footwork Reset",exact:true}).click();
 page.once("dialog",d=>d.accept());await page.getByRole("button",{name:"5 min",exact:true}).click();
 await expect(page.getByRole("heading",{name:"Footwork Reset · 5 min",exact:true})).toBeVisible();
 await page.reload();await page.getByRole("button",{name:"Pokračovat v přenosném tréninku",exact:true}).click();
 await expect(page.getByRole("heading",{name:"Footwork Reset · 5 min",exact:true})).toBeVisible();
});
test("browser back closes a variant picker then returns to Today without leaving Fitko",async({app,page})=>{
 await openControlled(page,app.url);await importNamedPlan(page,"Footwork Reset",["20 min","5 min"]);
 await page.getByRole("button",{name:"Footwork Reset",exact:true}).click();
 await expect(page.getByRole("button",{name:"5 min",exact:true})).toBeVisible();
 await page.evaluate(()=>history.back());await expect(page.getByRole("button",{name:"5 min",exact:true})).toHaveCount(0);
 await expect(page.getByRole("button",{name:"Trénink",exact:true})).toHaveAttribute("aria-current","page");
 await page.evaluate(()=>history.back());await expect(page.getByRole("button",{name:"Dnes",exact:true})).toHaveAttribute("aria-current","page");
 await page.evaluate(()=>history.back());await expect(page.getByRole("button",{name:"Dnes",exact:true})).toHaveAttribute("aria-current","page");
});
test("migrated timed variant pauses on Back and preserves the exact selected variant",async({app,page})=>{
 await openControlled(page,app.url);await importNamedPlan(page,"BH Reset",["15 min","5 min"]);
 await page.getByRole("button",{name:"BH Reset",exact:true}).click();await page.getByRole("button",{name:"5 min",exact:true}).click();
 await page.getByRole("button",{name:"Zahájit trénink",exact:true}).click();
 await page.getByRole("button",{name:"Spustit časovač",exact:true}).click();
 await expect(page.getByRole("button",{name:"Pozastavit",exact:true})).toBeVisible();
 await page.evaluate(()=>history.back());await page.getByRole("button",{name:"Pokračovat v přenosném tréninku",exact:true}).click();
 await expect(page.getByRole("heading",{name:"BH Reset · 5 min",exact:true})).toBeVisible();
 await expect(page.getByRole("button",{name:"Spustit časovač",exact:true})).toBeEnabled();
});

test("browser back pauses a portable timer before returning to the launcher",async({app,page})=>{
 await openControlled(page,app.url);
 const management=await openPortableManagement(page);
 await importPortable(page,management);
 await page.locator(".training-tile").filter({hasText:"E2E přenosný plán"}).click();
 await page.getByRole("button",{name:"Zahájit trénink",exact:true}).click();
 await page.getByRole("button",{name:"Spustit časovač",exact:true}).click();
 await expect(page.getByRole("button",{name:"Pozastavit",exact:true})).toBeVisible();
 await page.evaluate(()=>history.back());
 await page.getByRole("button",{name:"Pokračovat v přenosném tréninku",exact:true}).click();
 await expect(page.getByRole("heading",{name:"Testovací interval",exact:true})).toBeVisible();
 await expect(page.getByRole("button",{name:"Spustit časovač",exact:true})).toBeEnabled();
 await expect(page.getByRole("button",{name:"Pozastavit",exact:true})).toHaveCount(0);
});

test("fresh installation contains no seeded plans and persists the new format marker",async({app,page})=>{
 await openControlled(page,app.url);
 await expect(page.getByRole("button",{name:"Dnes",exact:true})).toBeVisible();
 await expect(page.getByRole("heading",{name:"BH Reset",exact:true})).toHaveCount(0);
 await expect(page.getByRole("heading",{name:"Footwork Reset",exact:true})).toHaveCount(0);
 await page.getByRole("button",{name:"Trénink",exact:true}).click();
 await expect(page.getByText("Zatím nemáš žádný tréninkový plán.",{exact:false})).toBeVisible();
 await expect(page.locator(".training-tile")).toHaveCount(0);
 const data=await page.evaluate(()=>JSON.parse(localStorage.getItem("fitko-data-v1")!));
 expect(data.planFormat).toBe(2);expect(data.workouts).toEqual([]);expect(data.timedPlans).toEqual([]);
 await page.reload();
 await page.getByRole("button",{name:"Trénink",exact:true}).click();
 await expect(page.locator(".training-tile")).toHaveCount(0);
});
test("existing local installation converts personal plans and calendar links exactly once",async({app,page})=>{
 test.setTimeout(180000);
 await page.addInitScript(()=>{if(localStorage.getItem("fitko-data-v1")!==null)return;localStorage.setItem("fitko-data-v1",JSON.stringify({
  schemaVersion:1,workouts:[{id:"personal",name:"Můj místní plán",regular:true,exercises:[{id:"custom",name:"Vlastní cvik",sets:2,reps:"10"}]}],
  timedPlans:[{id:"personal-interval",name:"Můj interval",kind:"mobility",steps:[{title:"Cvik",seconds:20,phase:"work",instruction:"Pohyb"}]}],
  sessions:[],measurements:[],health:[],nutrition:[],events:[{id:"ev",title:"Můj plán v kalendáři",date:"2026-12-15",kind:"strength",workoutId:"personal",durationMin:20,intensity:"moderate",recurrence:"none",note:""}],
  draft:null,timedDraft:null
 }));});
 await openControlled(page,app.url);
 await page.getByRole("button",{name:"Trénink",exact:true}).click({timeout:150000});
 await expect(page.locator(".training-tile").filter({hasText:"Můj místní plán"})).toHaveCount(1);
 await expect(page.locator(".training-tile").filter({hasText:"Můj interval"})).toHaveCount(1);
 await expect(page.locator(".training-tile").filter({hasText:"BH Reset"})).toHaveCount(1);
 await expect(page.locator(".training-tile").filter({hasText:"Footwork Reset"})).toHaveCount(1);
 const first=await page.evaluate(()=>JSON.parse(localStorage.getItem("fitko-data-v1")!));
 expect(first.planFormat).toBe(2);expect(first.workouts).toEqual([]);expect(first.timedPlans).toEqual([]);expect(first.events[0].id).toBe("ev");expect(first.events[0].workoutId).toBeUndefined();expect(first.events[0].portablePlan).toBeTruthy();
 const n=await page.locator(".training-tile").count();
 await page.reload();await page.getByRole("button",{name:"Trénink",exact:true}).click();
 await expect(page.locator(".training-tile")).toHaveCount(n);
 expect(await page.evaluate(()=>JSON.parse(localStorage.getItem("fitko-data-v1")!).events[0].portablePlan)).toEqual(first.events[0].portablePlan);
});
