import { readFile } from "node:fs/promises";
import { expect, test as base, type Page } from "@playwright/test";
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
  await page.getByRole("button", { name: /Trénink A/ }).click();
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
  await page.getByText("HIIT s kettlebellem", { exact: true }).click();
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
  await page.getByText("HIIT s kettlebellem", { exact: true }).click();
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
  await expect(
    page.locator(".history-card").filter({ hasText: "HIIT s kettlebellem" }),
  ).toHaveCount(1);
});

test("a timed plan can be copied, rearranged, renamed and archived without changing an active draft", async ({
  app,
  page,
}) => {
  await page.clock.install({ time: new Date("2026-04-06T13:00:00+02:00") });
  await openControlled(page, app.url);
  const openPlans = () =>
    page.getByRole("button", { name: "Trénink", exact: true }).click();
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
  const ankleCard = timed.locator(".timed-plan[open] > ol details").filter({
    has: page.getByText("Kotníky u stěny", { exact: true }),
  });
  await ankleCard.locator("summary").click();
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
  const mixedCard = page.locator("details.exercise-guide").filter({
    has: page
      .locator("summary")
      .filter({ hasText: "Roller / zvedání kolen ve visu" }),
  });
  await mixedCard.locator("summary").first().click();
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
