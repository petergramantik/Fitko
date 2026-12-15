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

async function importStrength(page:Page){
 const management=await openPortableManagement(page),decoded=await decodeFitkoV2(new Uint8Array(await portableFixture()));
 const m=decoded.manifest;m.plan.name="Silový test";m.plan.category="strength";m.plan.scheduleMode="regular";m.requiredFeatures=["sets"];m.plan.variants[0].blocks=[{id:"sets",type:"sets",title:"Testovací série",exerciseId:"ex",phase:"work",sets:2,repsMin:8,repsMax:12,load:{unit:"kg-per-hand",value:12.5}}];
 await management.getByLabel("Importovat balíček (.fitko)",{exact:true}).setInputFiles({name:"strength.fitko",mimeType:"application/zip",buffer:Buffer.from(await encodeFitkoV2(m,decoded.entries))});
 await management.getByRole("button",{name:"Potvrdit import",exact:true}).click();
 await page.locator(".training-tile").filter({hasText:"Silový test"}).click();
 await page.getByRole("button",{name:"Zahájit trénink",exact:true}).click();
}
async function recordSet(page:Page){
 await importStrength(page);
 await page.getByLabel("Opakování",{exact:true}).fill("8");
 await page.getByLabel(/Zátěž kg-per-hand/).fill("12.5");
 await page.getByRole("button",{name:"Potvrdit a pokračovat",exact:true}).click();
 await expect(page.getByText("Série 2/2 · 8–12 opakování",{exact:true})).toBeVisible();
}
async function resume(page:Page){
 await page.getByRole("button",{name:"Trénink",exact:true}).click();
 await page.getByRole("button",{name:"Pokračovat v přenosném tréninku",exact:true}).click();
}
async function exportFull(page:Page){
 await openSettings(page);const event=page.waitForEvent("download");
 await page.getByRole("button",{name:"Exportovat úplnou zálohu",exact:true}).click();
 return readFile((await (await event).path())!);
}

async function openSettings(page: Page) {
  await page.getByRole("button", { name: "Více", exact: true }).click();
  await page.getByRole("button", { name: "Nastavení a zálohy" }).click();
}

test("an offline timed draft keeps its timer and saves exactly one non-strength activity",async({app,page,context})=>{
 await page.clock.install({time:new Date("2026-04-06T13:00:00+02:00")});
 await openControlled(page,app.url);const management=await openPortableManagement(page);await importPortable(page,management);
 await page.locator(".training-tile").filter({hasText:"E2E přenosný plán"}).click();
 await page.getByRole("button",{name:"Zahájit trénink",exact:true}).click();
 await page.getByRole("button",{name:"Spustit časovač",exact:true}).click();await expect(page.getByRole("button",{name:"Pozastavit",exact:true})).toBeVisible();
 await page.clock.runFor(3000);await page.getByRole("button",{name:"Pozastavit",exact:true}).click();
 await expect(page.getByRole("button",{name:"Spustit časovač",exact:true})).toBeEnabled();
 const remaining=await page.getByRole("timer").innerText();expect(remaining).toMatch(/^0:0[5-8]$/);
 await context.setOffline(true);await page.reload();await resume(page);await expect(page.getByRole("timer")).toHaveText(remaining);
 await page.getByText("Technika provedení",{exact:true}).click();await expect(page.getByAltText("Ukázka cviku")).toBeVisible();
 await page.getByRole("button",{name:"Spustit časovač",exact:true}).click();await page.clock.runFor(9000);
 await expect(page.getByRole("timer")).toHaveText("0:00");
 await page.getByRole("button",{name:"Potvrdit a pokračovat",exact:true}).click();await page.getByRole("button",{name:"Potvrdit a pokračovat",exact:true}).click();
 await page.getByLabel("Skutečná délka tréninku (min)",{exact:true}).fill("1");await page.getByLabel("RPE",{exact:true}).fill("6");
 await page.getByRole("button",{name:"Uložit trénink",exact:true}).click();
 await page.getByRole("button",{name:"Progres",exact:true}).click();await expect(page.getByText(/^E2E přenosný plán · /)).toHaveCount(1);
 const backup=JSON.parse((await exportFull(page)).toString());expect(backup.runs).toHaveLength(1);expect(backup.runs[0].finishedAt).toBeDefined();expect(backup.data.sessions).toHaveLength(0);
});

test("a local plan can be renamed, edited and archived without changing an active snapshot",async({app,page})=>{
 await openControlled(page,app.url);let management=await openPortableManagement(page);await importPortable(page,management);
 await page.locator(".training-tile").filter({hasText:"E2E přenosný plán"}).click();await page.getByRole("button",{name:"Zahájit trénink",exact:true}).click();
 await expect(page.getByRole("timer")).toHaveText("0:10");await page.getByRole("button",{name:"Zpět (uloženo)",exact:true}).click();
 management=await openPortableManagement(page);await management.getByText("E2E přenosný plán · nárazový",{exact:true}).click();await management.getByRole("button",{name:"Upravit plán",exact:true}).click();
 await page.getByLabel("Název",{exact:true}).fill("Nová revize");
 await page.getByRole("button",{name:"Uložit plán",exact:true}).click();
 management=await openPortableManagement(page);await management.getByText("Nová revize · nárazový",{exact:true}).click();
 await management.getByRole("button",{name:"Přesunout do archivu",exact:true}).click();await expect(page.locator(".training-tile").filter({hasText:"Nová revize"})).toHaveCount(0);
 await management.getByText("Archiv plánů",{exact:true}).click();await management.getByRole("button",{name:"Obnovit plán",exact:true}).click();
 await expect(page.locator(".training-tile").filter({hasText:"Nová revize"})).toHaveCount(1);
 await resume(page);await expect(page.getByRole("heading",{name:"E2E přenosný plán · Krátká varianta",exact:true})).toBeVisible();await expect(page.getByRole("timer")).toHaveText("0:10");
});

test("offline strength draft survives a failed IndexedDB completion and can then be saved once",async({app,page,context})=>{
 await openControlled(page,app.url);await recordSet(page);
 await context.setOffline(true);await page.reload();await resume(page);
 await expect(page.getByText("Série 2/2 · 8–12 opakování",{exact:true})).toBeVisible();
 await page.getByRole("button",{name:"Přeskočit",exact:true}).click();await expect(page.getByRole("heading",{name:"Souhrn tréninku",exact:true})).toBeVisible();
 await page.evaluate(()=>{const original=IDBObjectStore.prototype.add;IDBObjectStore.prototype.add=function(value,key){if(this.name==="runs"&&value.finishedAt!==undefined)throw new DOMException("Simulated storage error","QuotaExceededError");return original.call(this,value,key);};});
 await page.getByRole("button",{name:"Uložit trénink",exact:true}).click();await expect(page.getByRole("alert")).toBeVisible();
 await page.reload();await resume(page);await expect(page.getByRole("heading",{name:"Souhrn tréninku",exact:true})).toBeVisible();
 await page.getByRole("button",{name:"Uložit trénink",exact:true}).click();await page.getByRole("button",{name:"Progres",exact:true}).click();
 await expect(page.getByText(/^Silový test · /)).toHaveCount(1);await page.getByText(/^Silový test · /).click();await page.getByText("Výsledky kroků",{exact:true}).click();await expect(page.getByText(/8 opak.*12.5/)).toBeVisible();
 const backup=JSON.parse((await exportFull(page)).toString());expect(backup.runs).toHaveLength(1);expect(backup.runs[0].id).not.toBe("active");
});

test("complete backup rejects invalid data and restores the previous active draft",async({app,page})=>{
 await openControlled(page,app.url);const empty=await exportFull(page);await recordSet(page);await openSettings(page);
 const input=page.getByLabel("Importovat úplnou zálohu",{exact:true});
 await input.setInputFiles({name:"invalid.json",mimeType:"application/json",buffer:Buffer.from("{}")});
 await expect(page.getByText(/Záloha FITKO: Neplatná struktura/)).toBeVisible();
 await expect(page.getByRole("button",{name:"Obnovit předchozí úplný stav",exact:true})).toHaveCount(0);
 page.on("dialog",d=>d.accept());await input.setInputFiles({name:"empty.json",mimeType:"application/json",buffer:empty});
 await expect(page.getByText(/Úplná záloha obnovena/)).toBeVisible();
 await page.getByRole("button",{name:"Dnes",exact:true}).click();await expect(page.getByRole("button",{name:"Pokračovat v přenosném tréninku",exact:true})).toHaveCount(0);
 await openSettings(page);await page.getByRole("button",{name:"Obnovit předchozí úplný stav",exact:true}).click();await expect(page.getByText(/Úplná záloha obnovena|Předchozí úplný stav obnoven/)).toBeVisible();
 await page.reload();await resume(page);await expect(page.getByText("Série 2/2 · 8–12 opakování",{exact:true})).toBeVisible();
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
  await resume(reopened);
  await expect(reopened.getByText("Série 2/2 · 8–12 opakování",{exact:true})).toBeVisible();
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

  const management=await openPortableManagement(page);await importPortable(page,management);
  await page.locator(".training-tile").filter({hasText:"E2E přenosný plán"}).click();
  await page.getByRole("button",{name:"Zahájit trénink",exact:true}).click();
  await page.getByText("Technika provedení",{exact:true}).click();
  await expect(page.getByAltText("Ukázka cviku")).toBeVisible();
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

test("migration preserves historical exercise snapshots and active confirmed sets",async({app,page})=>{
 const workout={id:"fixture-strength",name:"Zkušební pár cviků",exercises:[{id:"first",name:"Bench press",exerciseId:"bench",sets:2,reps:"6–8",targetWeight:25,targetUnit:"total"}]};
 await page.addInitScript(workout=>{if(localStorage.getItem("fitko-data-v1"))return;localStorage.setItem("fitko-data-v1",JSON.stringify({workouts:[workout],sessions:[{id:"logged",workoutId:workout.id,workoutSnapshot:workout,date:"2026-04-05",note:"",logs:{}}],draft:{id:"draft",workout,date:"2026-04-06",note:"",logs:{first:[{weight:25,reps:8,loadUnit:"total",confirmed:true,rir:2,techniqueStable:true}]}}}));},workout);
 await openControlled(page,app.url);await resume(page);await expect(page.getByText("Série 2/2 · 6–8 opakování",{exact:true})).toBeVisible();
 const raw=JSON.parse((await exportFull(page)).toString());expect(raw.data.planFormat).toBe(2);expect(raw.data.sessions[0].workoutSnapshot.exercises[0].exerciseId).toBe("bench");expect(raw.runs.find((r:any)=>r.id==="active").migrationProgress.strength.logs.first[0]).toMatchObject({weight:25,reps:8,rir:2});
});

test("editing a timed block preserves the previous active archive after reopening Fitko",async({app,page})=>{
 await test.step("Start the original ten-second interval",async()=>{
  await openControlled(page,app.url);const management=await openPortableManagement(page);await importPortable(page,management);
  await page.locator(".training-tile").filter({hasText:"E2E přenosný plán"}).click();
  await page.getByRole("button",{name:"Zahájit trénink",exact:true}).click();
  await expect(page.getByRole("heading",{name:"Testovací interval",exact:true})).toBeVisible();
  await expect(page.getByRole("timer")).toHaveText("0:10");
  await page.getByRole("button",{name:"Zpět (uloženo)",exact:true}).click();
 });
 await test.step("Edit both title and duration in the nested block editor",async()=>{
  const management=await openPortableManagement(page);
  await management.getByText("E2E přenosný plán · nárazový",{exact:true}).click();
  await management.getByRole("button",{name:"Upravit plán",exact:true}).click();
  await expect(page.getByRole("heading",{name:"Upravit přenosný plán",exact:true})).toBeVisible();
  const variant=page.locator("details.panel").filter({has:page.locator("summary").filter({hasText:/^Krátká varianta$/})}).last();
  await variant.locator(":scope > summary").click();
  const block=variant.locator("details.panel").first();
  await expect(block.locator(":scope > summary")).toHaveText("1. Testovací interval · Čas");
  await block.locator(":scope > summary").click();
  await expect(block.getByLabel("Název úseku",{exact:true})).toBeVisible();
  await block.getByLabel("Název úseku",{exact:true}).fill("Změněný interval");
  await block.getByLabel("Doba (s)",{exact:true}).fill("25");
  await page.getByRole("button",{name:"Uložit plán",exact:true}).click();
  await expect(page.getByRole("heading",{name:"Upravit přenosný plán",exact:true})).toHaveCount(0);
  await expect(page.locator(".training-tile").filter({hasText:"E2E přenosný plán"})).toBeVisible();
 });
 await test.step("Reload and verify the immutable active snapshot",async()=>{
  await page.reload();await resume(page);
  await expect(page.getByRole("heading",{name:"Testovací interval",exact:true})).toBeVisible();
  await expect(page.getByRole("timer")).toHaveText("0:10");
  await page.getByRole("button",{name:"Zpět (uloženo)",exact:true}).click();
 });
 await test.step("Export and verify the saved new revision independently",async()=>{
  const management=await openPortableManagement(page);
  await management.getByText("E2E přenosný plán · nárazový",{exact:true}).click();
  const event=page.waitForEvent("download");
  await management.getByRole("button",{name:"Exportovat plán",exact:true}).click();
  const d=await decodeFitkoV2(new Uint8Array(await readFile((await (await event).path())!)));
  expect(d.manifest.revision).toBe(2);
  expect(d.manifest.plan.variants[0].blocks[0]).toMatchObject({title:"Změněný interval",durationSec:25});
 });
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

 test("existing strength plan migrates into a FITKO archive with actual technique media",async({app,page})=>{
 test.setTimeout(180000);
 await page.addInitScript(()=>{if(localStorage.getItem("fitko-data-v1"))return;localStorage.setItem("fitko-data-v1",JSON.stringify({workouts:[{id:"A",name:"Trénink A",regular:true,exercises:[{id:"bench-one",name:"Bench press",exerciseId:"bench",sets:2,reps:"8–12"}]}],sessions:[],events:[],measurements:[],health:[],nutrition:[]}));});
 await openControlled(page,app.url);const management=await openPortableManagement(page);
 const migrated=management.locator(".portable-plan-entry").filter({hasText:"Trénink A"});await expect(migrated.locator(":scope > summary")).toContainText("· pravidelný",{timeout:150000});await migrated.locator(":scope > summary").click();
 const event=page.waitForEvent("download");await migrated.getByRole("button",{name:"Exportovat plán",exact:true}).click();
 const d=await decodeFitkoV2(new Uint8Array(await readFile((await (await event).path())!)));expect(d.manifest.exercises.length).toBeGreaterThan(0);expect(d.manifest.assets.some((x:{role:string})=>x.role==="technique")).toBe(true);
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
 await importNamedPlan(page,"Test bezpečnostního upozornění",["Základní varianta"]);
 await expect(page.locator(".training-tile").filter({hasText:"Test bezpečnostního upozornění"})).toBeEnabled();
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
 await expect(page.locator(".training-tile").filter({hasText:"BH Reset"})).toHaveCount(0);
 await expect(page.locator(".training-tile").filter({hasText:"Footwork Reset"})).toHaveCount(0);
 const first=await page.evaluate(()=>JSON.parse(localStorage.getItem("fitko-data-v1")!));
 expect(first.planFormat).toBe(2);expect(first.workouts).toEqual([]);expect(first.timedPlans).toEqual([]);expect(first.events[0].id).toBe("ev");expect(first.events[0].workoutId).toBeUndefined();expect(first.events[0].portablePlan).toBeTruthy();
 const n=await page.locator(".training-tile").count();
 await page.reload();await page.getByRole("button",{name:"Trénink",exact:true}).click();
 await expect(page.locator(".training-tile")).toHaveCount(n);
 expect(await page.evaluate(()=>JSON.parse(localStorage.getItem("fitko-data-v1")!).events[0].portablePlan)).toEqual(first.events[0].portablePlan);
});


test("unmarked personal document without stored plans does not reconstruct any presets",async({app,page})=>{
 await page.addInitScript(()=>{if(localStorage.getItem("fitko-data-v1")!==null)return;localStorage.setItem("fitko-data-v1",JSON.stringify({schemaVersion:1,sessions:[],events:[],measurements:[],health:[],nutrition:[]}));});
 await openControlled(page,app.url);
 await page.getByRole("button",{name:"Trénink",exact:true}).click();
 await expect(page.locator(".training-tile")).toHaveCount(0);
 await page.reload();await page.getByRole("button",{name:"Trénink",exact:true}).click();
 await expect(page.locator(".training-tile")).toHaveCount(0);
});
