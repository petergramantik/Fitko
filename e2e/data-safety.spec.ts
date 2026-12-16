import { encodeFitPlus, exerciseFingerprint } from "../src/domain/fitplus.ts";
import { createHash } from "node:crypto";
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

test.use({locale:"cs-CZ"});

async function openControlled(page: Page, url: string) {
  await page.goto(url);
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
}


async function catalog(page:Page){return page.evaluate(async()=>{const r=await fetch("./spec/catalog.json");return r.json();});}
async function fixture(page:Page,name="Native test",timed=false){const lib=await catalog(page);return {openset_version:"1.2",type:"workout",id:"test_"+name.toLowerCase().replace(/\W/g,"_"),name,library:{id:lib.id,version:lib.version},sports:["strength"],blocks:[{series:[{execution_mode:"SEQUENTIAL",exercises:[{exercise_id:"bench_press",sets:timed?[{dimensions:["duration"],duration:{type:"fixed",value:10,unit:"s"}}]:[{dimensions:["reps","load"],reps:{type:"fixed",value:8},load:{type:"fixed",value:20,unit:"kg"}},{dimensions:["reps","load"],reps:{type:"fixed",value:8},load:{type:"fixed",value:20,unit:"kg"}}]}]}]}]};}
async function openTraining(page:Page){await page.getByRole("button",{name:"Trénink",exact:true}).click();await expect(page.getByRole("heading",{name:"OpenSet tréninky"})).toBeVisible();}
async function openAdvancedFilters(page:Page){
 const toggle=page.locator(".training-filter-row").getByRole("button",{name:"Pokročilé filtry",exact:true});
 if(await toggle.getAttribute("aria-expanded")!=="true")await toggle.click();
 await expect(toggle).toHaveAttribute("aria-expanded","true");
}
async function manageTraining(page:Page,card:Locator,action:string){
 await card.getByRole("button",{name:"Spravovat trénink",exact:true}).click();
 await page.getByRole("dialog",{name:"Spravovat trénink"}).getByRole("button",{name:action,exact:true}).click();
}
async function importWorkout(page:Page,doc:unknown){await openTraining(page);await openAdvancedFilters(page);await expect(page.getByLabel("Importovat OpenSet JSON")).toBeEnabled();await page.getByLabel("Importovat OpenSet JSON").setInputFiles({name:"workout.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(doc))});const confirm=page.getByRole("button",{name:"Potvrdit import"});await expect(confirm.or(page.getByRole("alert"))).toBeVisible();await expect(page.getByRole("alert")).toHaveCount(0);await confirm.click();await expect(confirm).toHaveCount(0);}
async function trainingCard(page:Page,name:string){const card=page.locator(".training-catalog-card").filter({has:page.getByRole("heading",{name,exact:true})});await expect(card).toBeVisible();return card;}
async function expandCard(page:Page,name:string){const card=await trainingCard(page,name);const toggle=card.locator(".training-card-meta");if(await toggle.getAttribute("aria-expanded")!=="true")await toggle.click();return card;}
async function start(page:Page,name:string){const card=await expandCard(page,name);await card.getByRole("button",{name:"Zahájit trénink",exact:true}).click();await expect(page.getByRole("heading",{name,exact:true})).toBeVisible();}
async function confirmApp(page:Page,action:string){const modal=page.getByRole("dialog").and(page.locator(".fit-modal"));await expect(modal).toBeVisible();await modal.getByRole("button",{name:action,exact:true}).click();await expect(modal).toHaveCount(0);}
async function record(page:Page){await page.getByRole("spinbutton",{name:"Opakování",exact:true}).fill("8");await page.getByRole("spinbutton",{name:"Zátěž (kg)",exact:true}).fill("20");await page.getByRole("button",{name:"Potvrdit sérii"}).click();}
async function settings(page:Page){await page.getByRole("button",{name:"Více",exact:true}).click();await page.getByRole("button",{name:"Nastavení a zálohy"}).click();}
async function backup(page:Page){await settings(page);const event=page.waitForEvent("download");await page.getByRole("button",{name:"Exportovat úplnou zálohu OpenSet"}).click();return JSON.parse((await readFile((await (await event).path())!)).toString());}
async function library(page:Page){await page.getByRole("button",{name:"Více",exact:true}).click();await page.getByRole("button",{name:"Knihovna cviků"}).click();await expect(page.getByText(/982 z 982 cviků/)).toBeVisible();}
test("fresh native installation is empty and catalog includes all source records",async({app,page})=>{
 await openControlled(page,app.url);const c=await catalog(page);expect(c.exercises).toHaveLength(982);expect(c.exercises.filter((e:{id:string})=>e.id.startsWith("fedb_"))).toHaveLength(887);await openTraining(page);await expect(page.getByText("Zatím nemáš žádné tréninky.")).toBeVisible();
 const data=await page.evaluate(()=>JSON.parse(localStorage.getItem("fitko-data-v1")!));expect(data.planFormat).toBe(3);expect(data.workouts).toEqual([]);await library(page);
});
test("OpenSet workout survives offline reload and completes exactly once",async({app,page,context})=>{
 await openControlled(page,app.url);await importWorkout(page,await fixture(page));await start(page,"Native test");await record(page);await expect(page.getByText("1 / 2 sérií")).toBeVisible();
 await context.setOffline(true);await page.reload();await page.getByRole("button",{name:"Trénink",exact:true}).click();await expect(page.getByText("1 / 2 sérií")).toBeVisible();await record(page);await page.getByLabel(/RPE tréninku/).fill("6");await page.getByRole("button",{name:"Dokončit trénink"}).click();
 await page.getByRole("button",{name:"Progres",exact:true}).click();await expect(page.locator("summary").filter({hasText:/Native test ·/})).toHaveCount(1);const b=await backup(page);expect(b.snapshot.active).toHaveLength(0);expect(b.snapshot.executions).toHaveLength(1);expect(b.snapshot.executions[0].document.summary.sets_completed).toBe(2);
});
test("independent Plus works offline without changing workout prescriptions",async({app,page,context})=>{
 await openControlled(page,app.url);await context.setOffline(true);await page.reload();await library(page);await page.getByRole("searchbox",{name:"Vyhledat cvik"}).fill("bench press");
 const row=page.locator("details.library-exercise").filter({has:page.getByText("Tlaky s velkou činkou na rovné lavici",{exact:true})}).first();await row.locator("summary").click();await expect(row.getByRole("list",{name:"Fáze pohybu"}).getByRole("listitem")).toHaveCount(3);await expect(row.getByRole("region",{name:"Časté chyby a opravy"})).toBeVisible();await expect(row.getByRole("list",{name:"Fáze pohybu"}).getByRole("img")).toHaveCount(3);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(360);
});
test("paused timer survives offline restart",async({app,page,context})=>{
 await openControlled(page,app.url);await importWorkout(page,await fixture(page,"Timer test",true));await start(page,"Timer test");await page.getByRole("button",{name:"Spustit časovač"}).click();await page.getByRole("button",{name:"Pozastavit časovač",exact:true}).click();await expect(page.getByRole("button",{name:"Pokračovat v časovači",exact:true})).toBeEnabled();
 const remaining=await page.getByRole("timer").innerText();await context.setOffline(true);await page.reload();await page.getByRole("button",{name:"Trénink",exact:true}).click();await expect(page.getByRole("timer")).toHaveText(remaining);await page.getByRole("button",{name:"Vyplnit naměřený čas"}).click();await page.getByRole("button",{name:"Potvrdit sérii"}).click();await page.getByRole("button",{name:"Dokončit trénink"}).click();await expect(page.getByRole("heading",{name:"OpenSet tréninky"})).toBeVisible();
});
test("native backup restore and malformed backup rejection",async({app,page})=>{
 await openControlled(page,app.url);await importWorkout(page,await fixture(page));const b=await backup(page);expect(b.snapshot.workouts).toHaveLength(1);
 const input=page.getByLabel("Importovat zálohu OpenSet");const bad=structuredClone(b);bad.snapshot.workouts[0].document.blocks=[];
 await input.setInputFiles({name:"invalid.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(bad))});await expect(page.getByRole("status").filter({hasText:/OpenSet:/})).toBeVisible();
 await openTraining(page);await expect(page.getByRole("heading",{name:"Native test"})).toBeVisible();
 await settings(page);await page.getByLabel("Importovat zálohu OpenSet").setInputFiles({name:"valid.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(b))});await confirmApp(page,"Nahradit data");await expect(page.getByText("Záloha obnovena.",{exact:true})).toBeVisible();
 await openTraining(page);await expect(page.getByRole("heading",{name:"Native test"})).toHaveCount(1);
});
test("previous personal data retained, retired plans not silently converted",async({app,page})=>{
 await page.addInitScript(()=>{if(localStorage.getItem("fitko-data-v1"))return;localStorage.setItem("fitko-data-v1",JSON.stringify({planFormat:2,schemaVersion:1,workouts:[],timedPlans:[],sessions:[],measurements:[{id:"m",date:"2026-04-06",weight:80,fat:20,muscle:40,note:""}],health:[],nutrition:[],events:[{id:"e",title:"Old calendar",kind:"strength",date:"2026-12-15",durationMin:20,intensity:"moderate",recurrence:"none",note:"",portablePlan:{packageId:"old",variantId:"v"}}],draft:null,timedDraft:null}));});
 await openControlled(page,app.url);const state=await page.evaluate(()=>({now:JSON.parse(localStorage.getItem("fitko-data-v1")!),old:JSON.parse(localStorage.getItem("fitko-data-v1-before-openset")!)}));expect(state.now.planFormat).toBe(3);expect(state.now.measurements).toEqual(state.old.measurements);expect(state.now.events[0].portablePlan).toBeUndefined();expect(state.old.events[0].portablePlan).toBeTruthy();await openTraining(page);await expect(page.getByText("Zatím nemáš žádné tréninky.")).toBeVisible();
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
  await page.getByRole("button",{name:"Metrika těla",exact:true}).click();await page.getByRole("option",{name:"Tělesný tuk (%)",exact:true}).click();
  await expect(page.getByText(/Změna -0,6 p\. b\..*2 měření/)).toBeVisible();
  await page.reload();
  await page.getByRole("button", { name: "Progres", exact: true }).click();
  await expect(page.getByText(/Poslední měření 67,9 kg/)).toBeVisible();
  const raw = await page.evaluate(() => localStorage.getItem("fitko-data-v1"));
  expect(raw).not.toContain("example.invalid");
  expect(raw).not.toContain("synteticky-report.png");
});

test("mixed private library inherits matching Plus and runs new base-only exercise",async({app,page,context})=>{
 await openControlled(page,app.url);const base=await catalog(page);
 const exercise=structuredClone(base.exercises.find((e:{id:string})=>e.id==="bench_press"));
 for(const k of ["progressions","regressions","variations"])delete exercise[k];
 const mixed={openset_version:"1.2",type:"exercise_library",id:"private_test_library",name:"Test mixed library",version:"1.0.0",provider:"Test",license:"MIT",exercises:[exercise,{id:"new_test_movement",name:{cs:"Testovací nový cvik"},description:{cs:"Samostatná základní definice."},common_dimensions:[["reps"]]}]};
 await importWorkout(page,mixed);await expect(page.getByRole("button",{name:"Potvrdit import"})).toHaveCount(0);
 const doc=await fixture(page,"Mixed test");doc.library={id:mixed.id,version:mixed.version};doc.blocks[0].series[0].exercises[0].sets.splice(1);
 doc.blocks[0].series[0].exercises.push({exercise_id:"new_test_movement",sets:[{dimensions:["reps"],reps:{type:"fixed",value:8}}]} as any);
 await importWorkout(page,doc);await start(page,"Mixed test");
 await expect(page.locator("details > summary").filter({hasText:/^Technika$/})).toHaveCount(0);
 await expect(page.getByRole("heading",{name:"Fitko Plus"})).toBeVisible();
 await expect(page.getByRole("list",{name:"Fáze pohybu"}).locator("img")).toHaveCount(3);
 await context.setOffline(true);await record(page);
 await expect(page.getByRole("heading",{name:"Testovací nový cvik"})).toBeVisible();
 await expect(page.getByRole("heading",{name:"Fitko Plus"})).toHaveCount(0);
 await expect(page.getByText("Samostatná základní definice.",{exact:true})).toBeVisible();await page.getByRole("spinbutton",{name:"Opakování",exact:true}).fill("8");await page.getByRole("button",{name:"Potvrdit sérii"}).click();
 await page.getByRole("button",{name:"Dokončit trénink"}).click();await expect(page.getByRole("heading",{name:"OpenSet tréninky"})).toBeVisible();
 const b=await backup(page);expect(b.snapshot.executions[0].document.set_executions.map((s:{exercise_id:string})=>s.exercise_id)).toEqual(["bench_press","new_test_movement"]);
});
test("local Plus can replace and remove a guide without altering the exercise definition",async({app,page})=>{
 await openControlled(page,app.url);const base=await catalog(page);
 const index=await page.evaluate(async()=>await (await fetch("./spec/catalog-index.json")).json());
 const plus={format:"fitko-plus",version:"1.0.0",id:"test_bench_plus",revision:1,target:{libraryId:base.id,exerciseId:"bench_press",libraryVersion:base.version,fingerprint:index.fingerprints.bench_press},author:"Test",license:"MIT",review:{status:"expert",reviewer:"Test reviewer",date:"2026-01-01"},sources:[],locales:{cs:{setup:"Testovací místní Plus návod"},"en-US":{setup:"Local English instructions"}},assets:[]};
 await library(page);await page.getByText("Správa Plus balíčků",{exact:true}).click();
 await page.getByLabel("Importovat Plus").setInputFiles({name:"local-plus.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(plus))});
 await expect(page.getByText(/bench_press · test_bench_plus · revize 1/)).toBeVisible();
 await page.getByRole("searchbox",{name:"Vyhledat cvik"}).fill("bench press");
 const row=page.locator("details.library-exercise").filter({has:page.getByText("Tlaky s velkou činkou na rovné lavici",{exact:true})}).first();await row.locator("summary").click();
 await expect(row.getByText("Testovací místní Plus návod")).toBeVisible();
 // A technique-only update must leave the original graphics visible.
 await expect(row.locator("img").first()).toBeVisible();
 // The declared reviewer of the new text must not be attributed to the old media.
 await expect(row).toContainText("Technika · Deklarována odborná revize · Test reviewer");
 await expect(row).toContainText("Multimédia · Bez doložené odborné revize");
 await expectModules(row.locator("summary"),["language","technique","media"]);
 const other=await page.context().newPage();
 await openControlled(other,app.url);
 await chooseLanguage(other,"English");
 await expect(page.locator("details.library-exercise[open] summary")).toContainText("Bench Press");
 await expect(page.locator("details.library-exercise[open] .guide-body").first()).toContainText("Local English instructions");
 await chooseLanguage(other,"Automaticky podle zařízení");
 await expect(row.getByText("Testovací místní Plus návod")).toBeVisible();
 await other.close();
 await page.getByRole("button",{name:"Odstranit",exact:true}).click();await confirmApp(page,"Odstranit");
 await expect(row.getByText("Testovací místní Plus návod")).toHaveCount(0);
 await expect(row.getByRole("list",{name:"Fáze pohybu"}).getByRole("listitem")).toHaveCount(3);
 expect((await catalog(page)).exercises.find((e:{id:string})=>e.id==="bench_press")).toEqual(base.exercises.find((e:{id:string})=>e.id==="bench_press"));
 const b=await backup(page);expect(b.snapshot.plus).toHaveLength(0);expect(b.snapshot.plusSelection).toHaveLength(0);
});

test("AMRAP clock survives reload and finishes without fabricated sets",async({app,page,context})=>{
 await openControlled(page,app.url);const doc=await fixture(page,"AMRAP test");const s=doc.blocks[0].series[0];s.execution_mode="AMRAP";(s as any).rounds={type:"amrap"};(doc as any).app_fitko_amrap_seconds=120;(doc as any).x_extensions=["app_fitko"];
 await importWorkout(page,doc);await start(page,"AMRAP test");await page.getByRole("button",{name:"Spustit AMRAP"}).click();await record(page);
 await expect(page.getByText("1 sérií",{exact:true})).toBeVisible();await context.setOffline(true);await page.reload();await page.getByRole("button",{name:"Trénink",exact:true}).click();
 await expect(page.getByText("1 sérií",{exact:true})).toBeVisible();await expect(page.getByRole("timer")).toBeVisible();await page.getByRole("button",{name:"Ukončit AMRAP"}).click();await confirmApp(page,"Ukončit AMRAP");await page.getByRole("button",{name:"Dokončit trénink"}).click();
 await expect(page.getByRole("heading",{name:"OpenSet tréninky"})).toBeVisible();const b=await backup(page);expect(b.snapshot.active).toHaveLength(0);const d=b.snapshot.executions[0].document;expect(d.set_executions).toHaveLength(1);expect(d.summary.sets_skipped).toBe(0);expect(d.app_fitko_amrap.endedAt).toBeGreaterThanOrEqual(d.app_fitko_amrap.startedAt);
 await page.getByLabel("Importovat zálohu OpenSet").setInputFiles({name:"amrap-backup.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(b))});await confirmApp(page,"Nahradit data");await expect(page.getByText("Záloha obnovena.",{exact:true})).toBeVisible();
});
test("EMOM minute boundary survives offline reload",async({app,page,context})=>{
 await openControlled(page,app.url);const doc=await fixture(page,"EMOM test");const s=doc.blocks[0].series[0];s.execution_mode="EMOM";(s as any).rounds={type:"fixed",value:2};s.exercises[0].sets.splice(1);
 await importWorkout(page,doc);await start(page,"EMOM test");await page.getByRole("button",{name:"Spustit EMOM"}).click();await record(page);await expect(page.getByRole("heading",{name:"Další minuta EMOM"})).toBeVisible();
 await context.setOffline(true);await page.reload();await page.getByRole("button",{name:"Trénink",exact:true}).click();await expect(page.getByRole("heading",{name:"Další minuta EMOM"})).toBeVisible();
 const b=await backup(page);expect(b.snapshot.active[0].results).toHaveLength(1);expect(b.snapshot.active[0].emom.startedAt).toBeGreaterThan(0);
});
test("collection import persists all workouts with phase metadata",async({app,page})=>{
 await openControlled(page,app.url);const first=await fixture(page,"Phase A"),second=await fixture(page,"Phase B");
 const {openset_version,type,...a}=first;const {openset_version:v,type:t,...b}=second;
 await importWorkout(page,{openset_version:"1.2",type:"program",id:"test_program",name:"Test program",phases:[{name:"Phase",week_start:1,week_end:2,workouts:[a,b]}]});
 await expect(page.getByRole("heading",{name:"Phase A",exact:true})).toBeVisible();await expect(page.getByRole("heading",{name:"Phase B",exact:true})).toBeVisible();
 const saved=await backup(page);expect(saved.snapshot.workouts).toHaveLength(2);expect(saved.snapshot.workouts.every((p:any)=>p.document.app_fitko_collection.phase==="Phase")).toBeTruthy();
});

test("reused source exercise retains Czech Plus and actual load in mixed library offline",async({app,page,context})=>{
 await openControlled(page,app.url);const base=await catalog(page);
 const exercise=structuredClone(base.exercises.find((e:{id:string})=>e.id==="fedb_one_arm_dumbbell_row"));
 expect(exercise).toBeTruthy();expect(base.exercises.some((e:{id:string})=>e.id==="fitko_db_row")).toBeFalsy();
 for(const k of ["progressions","regressions","variations"])delete exercise[k];
 const mixed={openset_version:"1.2",type:"exercise_library",id:"test_source_reuse",name:"Test source reuse",version:"1.0.0",provider:"Test",license:"Unlicense",exercises:[exercise]};
 await importWorkout(page,mixed);
 const doc=await fixture(page,"Source reuse test");doc.library={id:mixed.id,version:mixed.version};
 Object.assign(doc,{x_extensions:["app_fitko"]});
 doc.blocks[0].series[0].exercises=[{exercise_id:exercise.id,note:"Synthetic movement instruction",sets:[{dimensions:["reps"],reps:{type:"fixed",value:8},app_fitko_record_load:"per_hand"}]}] as any;
 await importWorkout(page,doc);await context.setOffline(true);await start(page,"Source reuse test");
 await expect(page.getByText("Synthetic movement instruction",{exact:true})).toBeVisible();
 await expect(page.locator("details > summary").filter({hasText:/^Technika$/})).toHaveCount(0);
 await expect(page.getByRole("heading",{name:"Fitko Plus"})).toBeVisible();
 await expect(page.getByRole("list",{name:"Fáze pohybu"}).getByRole("listitem")).toHaveCount(3);
 await page.getByRole("spinbutton",{name:"Opakování",exact:true}).fill("8");await page.getByRole("spinbutton",{name:"Zátěž (kg na jednu činku), volitelné",exact:true}).fill("15");
 await page.getByRole("button",{name:"Potvrdit sérii"}).click();await page.getByRole("button",{name:"Dokončit trénink"}).click();
 const saved=await backup(page);const result=saved.snapshot.executions[0].document.set_executions[0];
 expect(result.exercise_id).toBe(exercise.id);expect(result.dimensions.load).toEqual({value:15,unit:"kg",completion:"not_logged"});expect(result.status).toBe("completed");
});

test("approved dashboard tiles, bottom-aligned fatigue, favorites and isolated variant",async({app,page})=>{
 await openControlled(page,app.url);const doc=await fixture(page,"Dashboard test");Object.assign(doc,{x_extensions:["app_fitko"],app_fitko_schedule:"regular"});
 await importWorkout(page,doc);await page.getByRole("button",{name:"Přidat do oblíbených"}).click();
 await page.getByRole("button",{name:"Dnes",exact:true}).click();
 await expect(page.locator(".dash-tiles .dash-tile")).toHaveCount(4);await expect(page.locator(".dash-weight").first()).toContainText("—");
 await expect(page.locator(".dash-favorites summary")).toContainText("1");await page.locator(".dash-favorites summary").click();await expect(page.locator(".dash-favorite")).toContainText("Dashboard test");
 await page.locator(".dash-workout summary").click();await page.getByRole("button",{name:"Varianty cviku 1",exact:true}).click();await page.getByRole("group",{name:"Výběr varianty cviku 1"}).getByRole("button",{name:/Tlaky s jednoručkami na rovné lavici/}).click();await expect(page.locator(".dash-changed")).toBeVisible();
 await page.getByRole("button",{name:"Zahájit trénink"}).click();await expect(page.getByRole("heading",{name:"Tlaky s jednoručkami na rovné lavici"})).toBeVisible();
 await expect(page.getByRole("spinbutton",{name:"Zátěž (kg)",exact:true})).toHaveCount(0);await expect(page.getByRole("spinbutton",{name:/^Zátěž \(kg (na jednu činku|celkem)\), volitelné$/})).toHaveValue("");
 const saved=await backup(page);expect(saved.snapshot.workouts[0].document.blocks[0].series[0].exercises[0].exercise_id).toBe("bench_press");expect(saved.snapshot.workouts[0].favorite).toBe(true);expect(saved.snapshot.active[0].workout.blocks[0].series[0].exercises[0].exercise_id).toBe("dumbbell_bench_press");
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(360);
});


test("duration group recommends once, switches inside card and saves only actual variant",async({app,page})=>{
 test.setTimeout(60000);
 await openControlled(page,app.url);
 const short=await fixture(page,"Testovací technika · 5 min"),long=await fixture(page,"Testovací technika · 15 min");
 for(const doc of [short,long]){Object.assign(doc,{x_extensions:["app_fitko"],app_fitko_schedule:"regular",app_fitko_category:"table-tennis"});doc.blocks[0].series[0].exercises[0].sets.splice(1);}
 await importWorkout(page,short);await importWorkout(page,long);
 await page.getByRole("button",{name:"Dnes",exact:true}).click();
 const card=page.locator(".dash-workout").filter({has:page.getByRole("heading",{name:"Testovací technika",exact:true})});
 await expect(card).toHaveCount(1);await expect(card.locator("summary")).toContainText("5 min · Doporučeno");
 await card.locator("summary").click();await card.getByRole("button",{name:"15 min",exact:true}).click();
 await expect(card.locator("summary")).toContainText("15 min · Ručně zvoleno");
 await card.getByRole("button",{name:"Zahájit trénink"}).click();
 await expect(page.getByRole("heading",{name:long.name,exact:true})).toBeVisible();
 await record(page);await page.getByRole("button",{name:"Dokončit trénink"}).click();
 await page.getByRole("button",{name:"Dnes",exact:true}).click();
 await expect(card).toHaveCount(0);
 const saved=await backup(page);
 expect(saved.snapshot.workouts).toHaveLength(2);expect(saved.snapshot.executions).toHaveLength(1);
 expect(saved.snapshot.executions[0].workout.id).toBe(long.id);
 expect(saved.snapshot.executions[0].workout.app_fitko_daily_recommendation).toMatchObject({recommendedWorkoutId:short.id,selectedWorkoutId:long.id});
 expect(saved.snapshot.workouts.every((p:any)=>!p.document.app_fitko_daily_recommendation)).toBeTruthy();
});


test("dashboard measurement date color and exercise descriptions accordion",async({app,page})=>{
 await page.clock.setFixedTime(new Date("2026-12-15T12:00:00+01:00"));
 await openControlled(page,app.url);
 await page.evaluate(()=>{const d=JSON.parse(localStorage.getItem("fitko-data-v1")!);d.bodyEntries=[{id:"old",date:"2026-11-30",weight:79,note:""}];localStorage.setItem("fitko-data-v1",JSON.stringify(d));});
 await page.reload();
 const age=page.locator(".dash-measurement-date");await expect(age).toHaveClass(/warn/);await expect(age).toHaveCSS("text-align","center");
 const doc=await fixture(page,"Accordion test");Object.assign(doc,{x_extensions:["app_fitko"],app_fitko_schedule:"regular"});
 const first=doc.blocks[0].series[0].exercises[0];Object.assign(first,{note:"Poznámka pouze k prvnímu cviku"});
 doc.blocks[0].series[0].exercises.push({...structuredClone(first),exercise_id:"back_squat",note:"Poznámka pouze ke druhému cviku"} as any);
 await importWorkout(page,doc);await page.getByRole("button",{name:"Dnes",exact:true}).click();
 const card=page.locator(".dash-workout").filter({has:page.getByRole("heading",{name:"Accordion test",exact:true})});
 await card.locator("summary").click();const toggles=card.locator(".dash-exercise-toggle");
 await expect(toggles).toHaveCount(2);await expect(card.locator(".dash-exercise-description")).toHaveCount(0);
 await toggles.nth(0).click();await expect(toggles.nth(0)).toHaveAttribute("aria-expanded","true");
 await expect(card.locator(".dash-exercise-description")).toContainText("Poznámka pouze k prvnímu cviku");
 await toggles.nth(1).click();await expect(toggles.nth(0)).toHaveAttribute("aria-expanded","false");
 await expect(card.locator(".dash-exercise-description")).toHaveCount(1);await expect(card.locator(".dash-exercise-description")).toContainText("Poznámka pouze ke druhému cviku");
 await toggles.nth(1).click();await expect(card.locator(".dash-exercise-description")).toHaveCount(0);
 await toggles.nth(0).click();await card.getByRole("button",{name:"Varianty cviku 1",exact:true}).click();await card.getByRole("group",{name:"Výběr varianty cviku 1"}).getByRole("button",{name:/Tlaky s jednoručkami na rovné lavici/}).click();
 await expect(toggles.nth(0)).toHaveAttribute("aria-expanded","true");await expect(card.locator(".dash-exercise-description")).not.toContainText("Poznámka pouze k prvnímu cviku");
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(360);
});


test("dashboard shows complete exercise instructions without title-prefixed duplicate",async({app,page})=>{
 await openControlled(page,app.url);
 const base=await catalog(page),exercise=structuredClone(base.exercises.find((e:{id:string})=>e.id==="bench_press"));
 for(const k of ["progressions","regressions","variations"])delete exercise[k];
 exercise.id="test_complete_instruction";exercise.name={cs:"Testovací pohyb"};exercise.description={cs:"Začni v klidné poloze. Dokonči celý pohyb bez spěchu."};
 const lib={openset_version:"1.2",type:"exercise_library",id:"test_instruction_library",name:"Test instruction library",version:"1.0.0",provider:"Test",license:"MIT",exercises:[exercise]};
 await importWorkout(page,lib);
 const doc=await fixture(page,"Complete guide test");doc.library={id:lib.id,version:lib.version};Object.assign(doc,{x_extensions:["app_fitko"],app_fitko_schedule:"regular"});
 const row=doc.blocks[0].series[0].exercises[0];row.exercise_id=exercise.id;Object.assign(row,{note:"Testovací pohyb — "+exercise.description.cs});Object.assign(row.sets[0],{note:"Samostatný pokyn pro první sérii."});
 await importWorkout(page,doc);await page.getByRole("button",{name:"Dnes",exact:true}).click();
 const card=page.locator(".dash-workout").filter({has:page.getByRole("heading",{name:"Complete guide test",exact:true})});
 await card.locator("summary").click();await card.locator(".dash-exercise-toggle").click();
 const desc=card.locator(".dash-exercise-description");
 await expect(desc.getByText(exercise.description.cs,{exact:true})).toHaveCount(1);
 await expect(desc).not.toContainText("Testovací pohyb —");
 await expect(desc).toContainText("Samostatný pokyn pro první sérii.");
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(360);
});
test("dashboard renders all existing Plus movement phases, not just the first",async({app,page})=>{
 await openControlled(page,app.url);
 const doc=await fixture(page,"Full Plus test");Object.assign(doc,{x_extensions:["app_fitko"],app_fitko_schedule:"regular"});
 await importWorkout(page,doc);
 const plan=await expandCard(page,doc.name);
 await expectModules(plan.locator(".dash-exercise-toggle"),["language","technique","media"]);
 await plan.locator(".dash-exercise-toggle").click();
 await expect(plan.locator(".dash-exercise-description img").first()).toBeVisible();
 await page.getByRole("button",{name:"Dnes",exact:true}).click();
 const card=page.locator(".dash-workout").filter({has:page.getByRole("heading",{name:"Full Plus test",exact:true})});
 await card.locator("summary").click();await card.locator(".dash-exercise-toggle").click();
 const desc=card.locator(".dash-exercise-description");
 await expectModules(card.locator(".dash-exercise-toggle"),["language","technique","media"]);
 await expect(desc.getByText("Příprava",{exact:true})).toBeVisible();
 await expect(desc.getByText("Dýchání",{exact:true})).toBeVisible();
 await expect(desc.getByRole("region",{name:"Časté chyby a opravy"}).getByText("Náprava:",{exact:true}).first()).toBeVisible();
 // Check actual source phase titles and text rather than assuming specific wording.
 await expect(desc.locator("img").first()).toBeVisible();
 const displayed=await desc.locator("p").allTextContents();
 await library(page);await page.getByRole("searchbox",{name:"Vyhledat cvik"}).fill("bench press");
 const entry=page.locator("details.library-exercise").filter({has:page.getByText("Tlaky s velkou činkou na rovné lavici",{exact:true})}).first();await entry.locator("summary").click();
 const phases=entry.getByRole("list",{name:"Fáze pohybu"}).getByRole("listitem");await expect(phases).toHaveCount(3);
 for(const phase of await phases.all()){const instruction=await phase.locator("p").innerText();expect(displayed).toContain(instruction);}
});


test("inline variant menu opens only one row, preserves selection and closes on selection",async({app,page})=>{
 await openControlled(page,app.url);
 const doc=await fixture(page,"Inline variant test");Object.assign(doc,{x_extensions:["app_fitko"],app_fitko_schedule:"regular"});
 const first=doc.blocks[0].series[0].exercises[0];doc.blocks[0].series[0].exercises.push({...structuredClone(first),exercise_id:"back_squat"} as any);
 await importWorkout(page,doc);await page.getByRole("button",{name:"Dnes",exact:true}).click();
 const card=page.locator(".dash-workout").filter({has:page.getByRole("heading",{name:"Inline variant test",exact:true})});await card.locator("summary").click();
 const one=card.getByRole("button",{name:"Varianty cviku 1",exact:true}),two=card.getByRole("button",{name:"Varianty cviku 2",exact:true});
 await one.click();await expect(card.locator(".dash-variant-menu")).toHaveCount(1);await expect(card.getByRole("group",{name:"Výběr varianty cviku 1"}).getByRole("button",{name:/Tlaky s velkou činkou na rovné lavici/}).first()).toHaveAttribute("aria-pressed","true");
 await two.click();await expect(one).toHaveAttribute("aria-expanded","false");await expect(two).toHaveAttribute("aria-expanded","true");
 await one.click();await card.getByRole("group",{name:"Výběr varianty cviku 1"}).getByRole("button",{name:/Tlaky s jednoručkami na rovné lavici/}).click();
 await expect(card.locator(".dash-variant-menu")).toHaveCount(0);await expect(card.locator(".dash-changed")).toContainText("Tlaky s jednoručkami na rovné lavici");
 await one.click();await expect(card.getByRole("group",{name:"Výběr varianty cviku 1"}).getByRole("button",{name:/Tlaky s jednoručkami na rovné lavici/})).toHaveAttribute("aria-pressed","true");
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(360);
});


test("AUTO pauses for full technique, resumes explicitly after reload and records timed intervals only",async({app,page,context})=>{
 test.setTimeout(60000);
 await openControlled(page,app.url);
 await page.evaluate(()=>localStorage.setItem("fitko-auto-settings-v1",JSON.stringify({prepareSeconds:0,resumeSeconds:0,sound:false,voice:false,vibration:false,wakeLock:false,countdown:false})));
 const doc=await fixture(page,"AUTO timed test",true);Object.assign(doc,{x_extensions:["app_fitko"],app_fitko_schedule:"regular"});
 const first=doc.blocks[0].series[0].exercises[0];
 Object.assign(first.sets[0],{duration:{type:"fixed",value:4,unit:"s"},rest_after:{type:"fixed",value:2,unit:"s"}});
 first.sets.push({dimensions:["duration"],duration:{type:"fixed",value:3,unit:"s"}} as any);
 await importWorkout(page,doc);await page.getByRole("button",{name:"Dnes",exact:true}).click();
 const card=page.locator(".dash-workout").filter({has:page.getByRole("heading",{name:"AUTO timed test",exact:true})});
 await card.getByRole("button",{name:"AUTO",exact:true}).click();
 const player=page.locator(".auto-player"),timer=player.getByRole("timer");
 await expect(player).toBeVisible();await expect(timer).toHaveText("00:04");await expect(player.locator(".auto-status")).toHaveText("Připraveno");
 await player.getByRole("button",{name:"Spustit",exact:true}).click();
 await expect(timer).toHaveText("00:03",{timeout:10000});
 await player.getByRole("button",{name:"Technika cviku",exact:true}).click();
 await expect(player.getByRole("dialog",{name:"Technika cviku"})).toBeVisible();
 await expect(player.getByText("Fitko Plus",{exact:true})).toBeVisible();
 await expect(player.locator(".auto-status")).toHaveText("Pozastaveno");
 await player.getByRole("button",{name:"Zavřít techniku",exact:true}).first().click();
 await expect(player.getByRole("button",{name:"Pokračovat",exact:true})).toBeVisible();
 await expect(timer).toHaveText(/00:0[1-3]/);
 const paused=await timer.innerText();
 await page.waitForTimeout(1400);await expect(timer).toHaveText(paused);
 await context.setOffline(true);await page.reload();
 await page.getByRole("button",{name:"Pokračovat v tréninku",exact:true}).click();
 await expect(player.locator(".auto-status")).toHaveText("Pozastaveno");await expect(timer).toHaveText(paused);
 await player.getByRole("button",{name:"Pokračovat",exact:true}).click();
 await expect(player.getByRole("heading",{name:"Pauza",exact:true})).toBeVisible({timeout:15000});
 await player.getByRole("button",{name:"Pozastavit",exact:true}).click();
 const rest=await timer.innerText();await page.waitForTimeout(1300);await expect(timer).toHaveText(rest);
 await player.getByRole("button",{name:"Pokračovat",exact:true}).click();
 await expect(player.getByRole("heading",{name:"Trénink dokončen",exact:true})).toBeVisible({timeout:20000});
 await player.getByLabel("RPE tréninku (0–10, volitelné)").fill("4");await player.getByRole("button",{name:"Uložit trénink"}).click();
 await expect(page.getByRole("heading",{name:"OpenSet tréninky"})).toBeVisible();
 const b=await backup(page);expect(b.snapshot.active).toHaveLength(0);expect(b.snapshot.executions).toHaveLength(1);
 const d=b.snapshot.executions[0].document;expect(d.app_fitko_auto).toEqual({activeMs:7000,restMs:2000});expect(d.app_fitko_session_rpe).toBe(4);
 expect(d.set_executions.map((s:any)=>s.dimensions.duration.value)).toEqual([4,3]);expect(d.set_executions[0].rest_actual).toBe(2);
});


test("daily selection removes the whole regular group, survives reload and pins explicitly added duration without duplication",async({app,page})=>{
 await page.clock.setFixedTime(new Date("2026-12-15T12:00:00+01:00"));await openControlled(page,app.url);
 const short=await fixture(page,"BH Daily Test 5 min",true),long=await fixture(page,"BH Daily Test 15 min",true);
 for(const d of [short,long])Object.assign(d,{sports:["table-tennis"],x_extensions:["app_fitko"],app_fitko_schedule:"regular"});
 await importWorkout(page,short);await importWorkout(page,long);
 await page.getByRole("button",{name:"Dnes",exact:true}).click();
 const card=page.locator(".dash-workout").filter({has:page.getByRole("heading",{name:"BH Daily Test",exact:true})});
 await expect(card).toHaveCount(1);const remove=card.getByRole("button",{name:"Odebrat z dnešních tréninků: BH Daily Test"});
 await expect(card.locator(".dash-workout-topline")).toContainText("PRAVIDELNÝ TRÉNINK");await expect(card.locator("summary").getByRole("button",{name:/Odebrat/})).toHaveCount(0);
 await remove.click();await expect(card).toHaveCount(0);
 await page.reload();const removed=page.locator(".dash-removed");await expect(removed.locator("summary>b")).toHaveText("Odebrané tréninky");await expect(removed.locator("summary>small")).toHaveText("1");await expect(card).toHaveCount(0);
 await removed.locator("summary").click();
 const restoredRow=removed.locator(".dash-removed-row"),restoreButton=restoredRow.getByRole("button",{name:"Obnovit",exact:true});await expect(restoreButton).toBeVisible();
 // Guard against the globally full-width secondary button collapsing the title.
 const originalViewport=page.viewportSize()!;
 for(const width of [320,360,412]){
   await page.setViewportSize({width,height:originalViewport.height});
   const metrics=await restoredRow.evaluate(el=>{const title=el.querySelector("span")!,button=el.querySelector("button")!,row=el.getBoundingClientRect(),t=title.getBoundingClientRect(),b=button.getBoundingClientRect();return {rowWidth:row.width,titleWidth:t.width,titleHeight:t.height,lineHeight:parseFloat(getComputedStyle(title).lineHeight),buttonWidth:b.width,buttonHeight:b.height,gap:b.left-t.right,buttonRight:b.right,rowRight:row.right,scrollWidth:document.documentElement.scrollWidth};});
   expect(metrics.titleWidth).toBeGreaterThan(100);expect(metrics.titleHeight).toBeLessThanOrEqual(metrics.lineHeight*3+1);expect(metrics.buttonWidth).toBeLessThan(metrics.rowWidth*0.5);expect(metrics.buttonHeight).toBeGreaterThanOrEqual(44);expect(metrics.gap).toBeGreaterThanOrEqual(8);expect(metrics.buttonRight).toBeLessThanOrEqual(metrics.rowRight+1);expect(metrics.scrollWidth).toBeLessThanOrEqual(width);
 }
 await page.setViewportSize(originalViewport);
 await restoreButton.click();await expect(card).toHaveCount(1);
 await openTraining(page);const plan=await expandCard(page,"BH Daily Test");await plan.getByRole("button",{name:"15 min",exact:true}).click();
 await plan.getByRole("button",{name:"Přidat na Dnes",exact:true}).click();await plan.getByRole("button",{name:"Již na Dnes",exact:true}).click();
 await page.getByRole("button",{name:"Dnes",exact:true}).click();
 const pinned=page.locator(".dash-workout").filter({has:page.getByRole("heading",{name:"BH Daily Test 15 min",exact:true})});
 await expect(pinned).toHaveCount(1);await expect(pinned.locator(".dash-workout-topline")).toContainText("RUČNĚ PŘIDÁNO");await expect(card).toHaveCount(0);
 const data=await page.evaluate(()=>JSON.parse(localStorage.getItem("fitko-data-v1")!));expect(data.events.filter((e:any)=>e.openSetWorkoutId)).toHaveLength(1);
 await pinned.getByRole("button",{name:/Odebrat z dnešních tréninků/}).click();await expect(pinned).toHaveCount(0);await expect(card).toHaveCount(0);
 await page.locator(".dash-removed summary").click();await page.locator(".dash-removed").getByRole("button",{name:"Obnovit",exact:true}).click();await expect(pinned).toHaveCount(1);
 await page.clock.setFixedTime(new Date("2026-12-16T12:00:00+01:00"));await page.reload();await expect(card).toHaveCount(1);await expect(pinned).toHaveCount(0);
});
test("AUTO discard after a recorded interval leaves no execution and can restart from Dnes",async({app,page})=>{
 test.setTimeout(60000);await openControlled(page,app.url);
 
 await page.evaluate(()=>localStorage.setItem("fitko-auto-settings-v1",JSON.stringify({prepareSeconds:0,resumeSeconds:0,sound:false,voice:false,vibration:false,wakeLock:false,countdown:false})));
 const doc=await fixture(page,"AUTO discard test",true);Object.assign(doc,{x_extensions:["app_fitko"],app_fitko_schedule:"regular"});
 const sets=doc.blocks[0].series[0].exercises[0].sets;
 Object.assign(sets[0],{duration:{type:"fixed",value:1,unit:"s"}});
 sets.push({dimensions:["duration"],duration:{type:"fixed",value:30,unit:"s"}} as any);
 await importWorkout(page,doc);await page.getByRole("button",{name:"Dnes",exact:true}).click();
 const card=page.locator(".dash-workout").filter({has:page.getByRole("heading",{name:"AUTO discard test",exact:true})});
 await card.getByRole("button",{name:"AUTO",exact:true}).click();
 const player=page.locator(".auto-player");await player.getByRole("button",{name:"Spustit",exact:true}).click();
 await expect(player.getByText("Úsek 2 z 2",{exact:true})).toBeVisible({timeout:10000});
 await player.getByRole("button",{name:"Zrušit bez uložení",exact:true}).click();await confirmApp(page,"Zrušit trénink");
 await expect(player).toHaveCount(0);await expect(card).toHaveCount(1);
 await card.getByRole("button",{name:"AUTO",exact:true}).click();await expect(player.getByText("Úsek 1 z 2",{exact:true})).toBeVisible();
 const originalViewport=page.viewportSize()!;
 for(const [width,height] of [[320,568],[360,640],[412,700],[640,360]]){
   await page.setViewportSize({width,height});
   for(const action of ["Přejít k souhrnu","Zrušit bez uložení"]){
     const button=player.getByRole("button",{name:action,exact:true});
     await button.scrollIntoViewIfNeeded();
     const m=await button.evaluate(el=>{const b=el.getBoundingClientRect(),p=el.closest(".auto-player")!,clock=p.querySelector(".auto-clock")!.getBoundingClientRect(),other=p.querySelector(el.classList.contains("auto-end")?".auto-cancel":".auto-end")!.getBoundingClientRect(),hit=document.elementFromPoint(b.x+b.width/2,b.y+b.height/2);return {width:b.width,height:b.height,top:b.top,bottom:b.bottom,left:b.left,right:b.right,clockBottom:clock.bottom,clockRight:clock.right,overlap:Math.min(b.right,other.right)-Math.max(b.left,other.left)>1&&Math.min(b.bottom,other.bottom)-Math.max(b.top,other.top)>1,hit:!!hit&&el.contains(hit),scrollWidth:p.scrollWidth,clientWidth:p.clientWidth};});
     expect(m.height).toBeGreaterThanOrEqual(44);expect(m.top).toBeGreaterThanOrEqual(-1);expect(m.bottom).toBeLessThanOrEqual(height+1);expect(m.left).toBeGreaterThanOrEqual(0);expect(m.right).toBeLessThanOrEqual(width+1);if(width>height)expect(m.clockRight).toBeLessThanOrEqual(m.left+1);else expect(m.clockBottom).toBeLessThanOrEqual(m.top+1);expect(m.overlap).toBe(false);expect(m.hit).toBe(true);expect(m.scrollWidth).toBeLessThanOrEqual(m.clientWidth+1);
   }
 }
 await page.setViewportSize(originalViewport);
 await player.getByRole("button",{name:"Přejít k souhrnu",exact:true}).click();await confirmApp(page,"Přejít k souhrnu");await expect(player.getByRole("heading",{name:"Trénink dokončen",exact:true})).toBeVisible();
 await player.getByRole("button",{name:"Zrušit bez uložení",exact:true}).click();await confirmApp(page,"Zrušit trénink");await expect(card).toHaveCount(1);
 const b=await backup(page);expect(b.snapshot.active).toHaveLength(0);expect(b.snapshot.executions).toHaveLength(0);expect(b.snapshot.workouts).toHaveLength(1);
});


test("discard does not persist proposed automatic load progression; successful completion does",async({app,page})=>{
 test.setTimeout(60000);page.setDefaultTimeout(10000);
 await page.clock.setFixedTime(new Date("2026-12-15T12:00:00+01:00"));await openControlled(page,app.url);
 const doc=await fixture(page,"Coach discard test");
 for(const set of doc.blocks[0].series[0].exercises[0].sets)Object.assign(set,{load:{type:"fixed",value:40,unit:"kg"}});
 await test.step("Import and commit test plan",async()=>{
  await importWorkout(page,doc);
  await expect(await trainingCard(page,"Coach discard test")).toBeVisible();
 });
 const snapshot=()=>page.evaluate(async()=>{
  const db=await new Promise<IDBDatabase>((ok,fail)=>{const r=indexedDB.open("fitko-openset",3);r.onsuccess=()=>ok(r.result);r.onerror=()=>fail(r.error);});
  try{return await new Promise<{workouts:any[];executions:any[];active:any[]}>((ok,fail)=>{
   const tx=db.transaction(["workouts","executions","active"],"readonly"),w=tx.objectStore("workouts").getAll(),e=tx.objectStore("executions").getAll(),a=tx.objectStore("active").getAll();
   tx.oncomplete=()=>ok({workouts:w.result,executions:e.result,active:a.result});tx.onabort=()=>fail(tx.error);tx.onerror=()=>fail(tx.error);
  });}finally{db.close();}
 });
 await test.step("Seed two valid prior performances and enable coach",async()=>{
  // The separate UI completion tests cover creating history; generate the
  // same valid execution format here without changing the browser clock mid-run.
  const {expandOpenSet,recordOpenSet,completeOpenSet}=await import("../src/domain/opensetEngine.ts");
  const {automaticNativeRevision}=await import("../src/domain/opensetCoach.ts");
  const plan=(await snapshot()).workouts[0],library=await catalog(page);
  const runs=["2026-12-13T10:00:00Z","2026-12-14T10:00:00Z"].map((time,i)=>{
   const id="coach-fixture-"+i,results=expandOpenSet(plan.document,library).map(s=>recordOpenSet(s,{started_at:time,completed_at:time,actuals:{reps:{value:8},load:{value:40,unit:"kg"}},quality:{rir:2,techniqueStable:true}}));
   return {id,planId:plan.id,workout:plan.document,library,document:completeOpenSet(plan.document,library,results,{id,started_at:time,completed_at:time})};
  });
  const data=await page.evaluate(()=>{const data=JSON.parse(localStorage.getItem("fitko-data-v1")!);data.coachAuto=true;data.dailyTraining??=[];data.equipment=[{id:"b",name:"Bar",kind:"bar",kg:20,count:1},{id:"p",name:"Plates",kind:"plate",kg:10,count:2},{id:"p2",name:"Small plates",kind:"plate",kg:1,count:2}];localStorage.setItem("fitko-data-v1",JSON.stringify(data));return data;});
  expect(automaticNativeRevision(data,plan,runs,"2026-12-15",false).suggestions[0]?.nextKg).toBe(42);
  await page.evaluate(async runs=>{
   const db=await new Promise<IDBDatabase>((ok,fail)=>{const r=indexedDB.open("fitko-openset",3);r.onsuccess=()=>ok(r.result);r.onerror=()=>fail(r.error);});
   try{await new Promise<void>((ok,fail)=>{const tx=db.transaction("executions","readwrite");for(const r of runs)tx.objectStore("executions").add(r);tx.oncomplete=()=>ok();tx.onabort=()=>fail(tx.error);tx.onerror=()=>fail(tx.error);});}finally{db.close();}
  },runs);
  await page.reload();await openTraining(page);
 });
 await test.step("Discard an automatically revised draft without changing plan",async()=>{
  await start(page,"Coach discard test");
  await expect(page.locator(".manual-set__target")).toContainText("42 kg");
  const during=await snapshot();expect(during.active[0].pendingRevision.document.blocks[0].series[0].exercises[0].sets[0].load.value).toBe(42);
  expect(during.workouts[0].document.blocks[0].series[0].exercises[0].sets[0].load.value).toBe(40);
  await page.getByRole("button",{name:"Zrušit trénink",exact:true}).click();await confirmApp(page,"Zrušit trénink");
  await expect(page.getByRole("button",{name:"Zrušit trénink",exact:true})).toHaveCount(0);
  const before=await snapshot();expect(before.active).toHaveLength(0);expect(before.executions).toHaveLength(2);expect(before.workouts[0].document.blocks[0].series[0].exercises[0].sets[0].load.value).toBe(40);
 });
 await test.step("Commit the same revision only after completed execution",async()=>{
  await openTraining(page);await start(page,"Coach discard test");await expect(page.locator(".manual-set__target")).toContainText("42 kg");
  for(let i=0;i<2;i++){
   await page.getByRole("spinbutton",{name:"Opakování",exact:true}).fill("8");await page.getByRole("spinbutton",{name:"Zátěž (kg)",exact:true}).fill("42");
   const quality=page.locator("summary").filter({hasText:"Hodnocení série"});if(await quality.evaluate(el=>!el.closest("details")!.open))await quality.click();
   await page.getByLabel(/RIR \(opakování/).fill("2");await page.getByLabel("Technika byla stabilní a bez bolesti").check();
   await page.getByRole("button",{name:"Potvrdit sérii"}).click();
   await expect(page.getByText((i+1)+" / 2 sérií",{exact:true})).toBeVisible();
  }
  await page.getByRole("button",{name:"Dokončit trénink",exact:true}).click();
  await expect(page.getByRole("heading",{name:"OpenSet tréninky"})).toBeVisible();
  const after=await snapshot();expect(after.active).toHaveLength(0);expect(after.executions).toHaveLength(3);expect(after.workouts[0].document.blocks[0].series[0].exercises[0].sets[0].load.value).toBe(42);
 });
});

test("training search stays compact and a read-only plan leads to manual entry above Plus",async({app,page})=>{
 await openControlled(page,app.url);
 await openTraining(page);
 const row=page.locator(".training-filter-row");
 const search=row.getByRole("searchbox",{name:"Vyhledat trénink"});
 await expect(search).toBeVisible();
 await expect(row.getByRole("button",{name:"Pokročilé filtry"})).toHaveAttribute("aria-expanded","false");
 await expect(row.getByRole("button",{name:"Filtrovat oblíbené"})).toBeVisible();
 await expect(page.getByRole("button",{name:"Nový trénink",exact:true})).toHaveCount(0);
 await expect(page.getByLabel("Importovat OpenSet JSON")).toHaveCount(0);
 await importWorkout(page,await fixture(page,"Tlaky s činkou"));
 await search.fill("chůze");
 await expect(page.locator(".training-catalog-card")).toHaveCount(0);
 await search.fill("tlaky");
 const card=await expandCard(page,"Tlaky s činkou");
 await expect(card.getByRole("button",{name:"AUTO",exact:true})).toHaveCount(0);
 const exercise=card.locator(".dash-exercise-toggle");
 await expect(exercise).toContainText("2 × 8 · 20 kg");
 await exercise.click();
 await expect(card.getByRole("spinbutton")).toHaveCount(0);
 const startButton=card.getByRole("button",{name:"Zahájit trénink"});
 for(const width of [320,360,390]){
  await page.setViewportSize({width,height:800});
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(width);
  const startBox=(await startButton.boundingBox())!;
  expect(startBox.y+startBox.height).toBeLessThanOrEqual((await exercise.boundingBox())!.y+1);
 }
 await page.setViewportSize({width:360,height:800});
 await startButton.click();
 await expect(page.getByRole("spinbutton",{name:"Opakování",exact:true})).toHaveValue("");
 await expect(page.getByRole("spinbutton",{name:"Zátěž (kg)",exact:true})).toHaveValue("");
 const confirm=page.getByRole("button",{name:"Potvrdit sérii"});
 await expect(confirm).toBeInViewport({ratio:1});
 const button=(await confirm.boundingBox())!;
 expect(button.y+button.height).toBeLessThan(728);
 const illustration=page.locator(".manual-set img").first();
 await expect(illustration).toBeVisible();
 expect((await illustration.boundingBox())!.y).toBeGreaterThan(button.y+button.height);
 const rating=page.locator(".manual-set__rating summary");
 await rating.click();
 await page.getByRole("spinbutton",{name:/^RIR/}).fill("0");
 await rating.click();
 await expect(rating).toContainText("RIR 0");
});

test("training editor keeps independent searches and returns to invalid exercise before saving",async({app,page})=>{
 await page.setViewportSize({width:320,height:568});
 await openControlled(page,app.url);
 await openTraining(page);
 await openAdvancedFilters(page);
 await page.getByRole("button",{name:"Nový trénink",exact:true}).click();
 await page.getByRole("textbox",{name:"Název",exact:true}).fill("Můj silový plán");
 const search=page.getByRole("searchbox",{name:"Vyhledat cvik"});
 await search.fill("bench_press");
 const first=page.getByRole("button",{name:"Cvik 1",exact:true});
 await first.click();
 await page.getByRole("option",{name:"Tlaky s velkou činkou na rovné lavici",exact:true}).click();
 await page.getByRole("spinbutton",{name:"Zátěž (kg)"}).fill("25");
 await page.getByRole("button",{name:"Přidat cvik"}).click();
 await expect(search).toHaveValue("");
 await search.fill("back_squat");
 await page.locator(".training-editor-toggle").first().click();
 await expect(search).toHaveValue("bench_press");
 const save=page.getByRole("button",{name:"Uložit trénink"});
 await expect(save).toBeInViewport({ratio:1});
 await save.click();
 await expect(page.getByRole("alert")).toHaveText("Vyber cvik.");
 await expect(search).toHaveValue("back_squat");
 const second=page.getByRole("button",{name:"Cvik 2",exact:true});
 await expect(second).toBeFocused();
 await second.click();
 await page.getByRole("option",{name:"Dřep s velkou činkou na zádech",exact:true}).click();
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(320);
 await save.click();
 const card=await expandCard(page,"Můj silový plán");
 await expect(page.locator(".training-advanced")).toHaveCount(0);
 const exercises=card.locator(".dash-exercise-toggle");
 await expect(exercises).toHaveCount(2);
 await expect(exercises.first()).toContainText("3 × 8–12 · 25 kg");
 await expect(exercises.last()).toContainText("Dřep s velkou činkou na zádech");
});

test("compact catalog filters, variant selection, favorite and one-tap today share live data",async({app,page})=>{
 await page.clock.setFixedTime(new Date("2026-12-15T12:00:00+01:00"));await openControlled(page,app.url);
 const short=await fixture(page,"BH Catalog 5 min",true),long=await fixture(page,"BH Catalog 15 min",true);
 for(const d of [short,long])Object.assign(d,{sports:["table-tennis"],x_extensions:["app_fitko"],app_fitko_schedule:"regular"});
 await importWorkout(page,short);await importWorkout(page,long);await importWorkout(page,await fixture(page,"Catalog strength"));
 await expect(page.locator(".training-catalog-card")).toHaveCount(2);
 const row=page.locator(".training-filter-row"),boxes=await row.locator(":scope > *").evaluateAll(nodes=>nodes.map(n=>n.getBoundingClientRect().top));expect(Math.max(...boxes)-Math.min(...boxes)).toBeLessThan(3);
 const group=await expandCard(page,"BH Catalog");await group.getByRole("button",{name:"15 min",exact:true}).click();
 for(const width of [320,360,390]){
  await page.setViewportSize({width,height:800});
  const variants=(await group.getByRole("group",{name:"Délka tréninku"}).boundingBox())!;
  const manual=(await group.getByRole("button",{name:"Zahájit trénink"}).boundingBox())!;
  const auto=(await group.getByRole("button",{name:"AUTO",exact:true}).boundingBox())!;
  const exercise=(await group.locator(".dash-exercise-toggle").first().boundingBox())!;
  expect(variants.y+variants.height).toBeLessThanOrEqual(manual.y+1);
  expect(Math.abs(manual.y-auto.y)).toBeLessThan(1);
  expect(manual.x+manual.width).toBeLessThanOrEqual(auto.x);
  expect(auto.y+auto.height).toBeLessThanOrEqual(exercise.y+1);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(width);
 }
 await page.setViewportSize({width:360,height:800});
 await group.getByRole("button",{name:"Přidat do oblíbených"}).click();await expect(group.getByRole("button",{name:"Odebrat z oblíbených"})).toBeVisible();
 await row.getByRole("button",{name:"Filtrovat oblíbené"}).click();await expect(page.locator(".training-catalog-card")).toHaveCount(1);
 await openAdvancedFilters(page);await page.locator(".training-advanced").getByRole("button",{name:"AUTO",exact:true}).click();await page.getByRole("button",{name:"Sport",exact:true}).click();await page.getByRole("option",{name:"Stolní tenis",exact:true}).click();
 await row.getByRole("button",{name:"Pokročilé filtry"}).click();
 await expect(row.locator(".training-filter-count")).toHaveText("2");
 await expect(group).toBeVisible();await group.getByRole("button",{name:"Přidat na Dnes",exact:true}).click();await expect(group.getByRole("button",{name:"Již na Dnes",exact:true})).toBeVisible();
 await page.reload();await openTraining(page);await expect(page.locator(".training-catalog-card")).toHaveCount(1);
 await page.getByRole("button",{name:"Dnes",exact:true}).click();await expect(page.locator(".dash-workout").filter({has:page.getByRole("heading",{name:"BH Catalog 15 min",exact:true})})).toHaveCount(1);
 await page.locator(".dash-favorites summary").click();await expect(page.locator(".dash-favorite")).toContainText("BH Catalog");
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(360);
});

test("sharing exports only workout definitions, deduplicates import and works without original library",async({app,page})=>{
 await openControlled(page,app.url);const doc=await fixture(page,"Portable share test",true);await importWorkout(page,doc);
 const card=await expandCard(page,"Portable share test");await manageTraining(page,card,"Sdílet");
 const modal=page.getByRole("dialog",{name:"Sdílet trénink"});await expect(modal).toBeVisible();
 const download=page.waitForEvent("download");await modal.getByRole("button",{name:/Uložit soubor Fitko/}).click();const payload=JSON.parse((await readFile((await (await download).path())!)).toString());
 expect(Object.keys(payload).sort()).toEqual(["format","items","version"]);expect(payload.format).toBe("fitko-workouts");expect(payload.items).toHaveLength(1);
 expect(payload.items[0].library.exercises.length).toBeLessThan((await catalog(page)).exercises.length);expect(payload.items[0].document.blocks).toEqual(doc.blocks);expect(payload.items[0].document.library.id).toBe(payload.items[0].library.id);
 await modal.getByRole("button",{name:"Zavřít dialog"}).click();
 const file={name:"share.fitko.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(payload))};await openAdvancedFilters(page);await page.getByLabel("Importovat OpenSet JSON").setInputFiles(file);
 await expect(page.getByText("1 již uložených tréninků bude vynecháno.")).toBeVisible();await expect(page.getByRole("button",{name:"Potvrdit import"})).toBeDisabled();await page.getByRole("button",{name:"Zrušit",exact:true}).click();
 await manageTraining(page,card,"Odstranit");await confirmApp(page,"Odstranit");await expect(card).toHaveCount(0);
 await openAdvancedFilters(page);await page.getByLabel("Importovat OpenSet JSON").setInputFiles(file);await page.getByRole("button",{name:"Potvrdit import"}).click();await start(page,"Portable share test");
 await expect(page.getByRole("heading",{name:"Portable share test",exact:true})).toBeVisible();
});

test("calendar and destructive confirmation stay inside Fitko UI and Back closes dialog first",async({app,page})=>{
 await openControlled(page,app.url);page.on("dialog",()=>{throw Error("Unexpected native browser dialog");});
 await page.getByRole("button",{name:"Kalendář",exact:true}).click();await page.getByRole("button",{name:"Nová aktivita"}).click();
 await page.getByRole("button",{name:"Otevřít kalendář"}).first().click();await expect(page.getByRole("dialog",{name:"Vybrat datum"})).toBeVisible();
 await page.goBack();await expect(page.getByRole("dialog",{name:"Vybrat datum"})).toHaveCount(0);await expect(page.getByRole("heading",{name:"Nová aktivita"})).toBeVisible();
 await page.getByRole("button",{name:"Typ",exact:true}).click();await expect(page.getByRole("listbox",{name:"Typ"})).toBeVisible();await page.keyboard.press("Escape");await expect(page.getByRole("listbox",{name:"Typ"})).toHaveCount(0);
 await page.goBack();await expect(page.getByRole("dialog")).toBeVisible();await page.getByRole("dialog").getByRole("button",{name:"Zpět",exact:true}).click();await expect(page.getByRole("heading",{name:"Nová aktivita"})).toBeVisible();
 await page.goBack();await confirmApp(page,"Zahodit");await expect(page.getByRole("heading",{name:"Kalendář",exact:true})).toBeVisible();
 expect(await page.locator('select,input[type="date"],input[type="time"]').count()).toBe(0);
});


test("planned activity uses blue styling without changing the workout accent",async({app,page})=>{
 await page.clock.setFixedTime(new Date("2026-12-15T12:00:00+01:00"));await openControlled(page,app.url);
 await page.evaluate(()=>{const d=JSON.parse(localStorage.getItem("fitko-data-v1")!);d.events.push({id:"blue_activity",title:"Stolní tenis – trénink",kind:"table-tennis",date:"2026-12-15",time:"18:00",durationMin:120,intensity:"moderate",recurrence:"none",note:""});localStorage.setItem("fitko-data-v1",JSON.stringify(d));});
 await page.reload();const activity=page.locator(".daily-activity").filter({has:page.getByRole("heading",{name:"Stolní tenis – trénink",exact:true})});await expect(activity).toBeVisible();
 const colors=await activity.evaluate(el=>({border:getComputedStyle(el).borderTopColor,title:getComputedStyle(el.querySelector("h2")!).color,icon:getComputedStyle(el.querySelector(".daily-activity-head svg")!).color}));expect(colors).toEqual({border:"rgb(96, 165, 250)",title:"rgb(96, 165, 250)",icon:"rgb(96, 165, 250)"});
 const doc=await fixture(page,"Green training",true);Object.assign(doc,{x_extensions:["app_fitko"],app_fitko_schedule:"regular"});await importWorkout(page,doc);await page.getByRole("button",{name:"Dnes",exact:true}).click();
 const training=page.locator(".dash-workout").filter({has:page.getByRole("heading",{name:"Green training",exact:true})});await expect(training).toBeVisible();expect(await training.evaluate(el=>getComputedStyle(el).borderTopColor)).toBe("rgb(163, 230, 53)");
});

async function chooseLanguage(page:Page,option:string){
 await settings(page);
 await page.getByRole("button",{name:"Jazyk obsahu",exact:true}).click();
 await page.getByRole("option",{name:option,exact:true}).click();
 await expect(page.getByRole("button",{name:"Jazyk obsahu",exact:true})).toHaveText(option);
}

test("V3.4 switches content offline, searches aliases in either language and marks unavailable instructions",async({app,page,context})=>{
 await page.setViewportSize({width:320,height:568});
 await openControlled(page,app.url);
 await context.setOffline(true);
 await library(page);
 const search=page.getByRole("searchbox",{name:"Vyhledat cvik"});
 const summaries=page.locator("details.library-exercise > summary");
 await search.fill("BARBELL BACK SQUAT");
 await expect(summaries.getByText("Dřep s velkou činkou na zádech",{exact:true})).toBeVisible();
 await search.fill("fedb_iron_cross");
 await summaries.getByText("Železný kříž",{exact:true}).click();
 await expect(page.getByText("Základní návod není k dispozici.",{exact:true})).toBeVisible();
 await chooseLanguage(page,"English");
 await library(page);
 await search.fill("ZADNI DREP S CINKOU");
 await summaries.getByText("Back Squat",{exact:true}).click();
 await expect(page.getByText(/A squat variation with the barbell/)).toBeVisible();
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(320);
 await page.reload();
 await openTraining(page);
 await openAdvancedFilters(page);await page.getByRole("button",{name:"Nový trénink",exact:true}).click();
 await page.getByRole("searchbox",{name:"Vyhledat cvik"}).fill("zadni drep s cinkou");
 await page.getByRole("button",{name:"Cvik 1",exact:true}).click();
 await expect(page.getByRole("option",{name:"Back Squat",exact:true})).toBeVisible();
});

test("V3.4 legacy plan stays on 0.2.0 through offline execution, history, progress and backup",async({app,page,context})=>{
 test.setTimeout(60000);
 await openControlled(page,app.url);
 const doc=await fixture(page,"Legacy workout");
 doc.library.version="0.2.0";
 await context.setOffline(true);
 await importWorkout(page,doc);
 const csName="Tlaky s velkou činkou na rovné lavici";
 const card=await expandCard(page,doc.name);
 await expect(card.locator(".dash-exercise-toggle")).toContainText(csName);
 await start(page,doc.name);
 await expect(page.getByRole("heading",{name:csName})).toBeVisible();
 await expect(page.getByText(/Vodorovný tlakový pohyb/)).toBeVisible();
 await record(page);
 await expect(page.getByText("1 / 2 sérií")).toBeVisible();
 await chooseLanguage(page,"English");
 await page.getByRole("button",{name:"Trénink",exact:true}).click();
 await expect(page.getByRole("heading",{name:"Bench Press",exact:true})).toBeVisible();
 await record(page);
 await page.getByRole("button",{name:"Dokončit trénink"}).click();
 await page.getByRole("button",{name:"Progres",exact:true}).click();
 const history=page.locator("details").filter({has:page.locator("summary").filter({hasText:/Legacy workout ·/})}).last();
 await history.locator("summary").click();
 await expect(history.getByText("Bench Press",{exact:true})).toHaveCount(2);
 await expect(page.locator(".fit-select-trigger").filter({hasText:"Bench Press"})).toBeVisible();
 const saved=await backup(page);
 expect(saved.snapshot.workouts[0].document.library.version).toBe("0.2.0");
 const original=saved.snapshot.libraries[0].library;
 expect(original.version).toBe("0.2.0");
 expect(original.exercises.find((e:{id:string})=>e.id==="bench_press").name.cs).toBe("Bench press");
 expect(saved.snapshot.executions[0].library.version).toBe("0.2.0");
});

test.describe("V3.4 English device",()=>{
 test.use({locale:"en-US"});
 test("AUTO guide follows the language preference without changing the Plus fallback",async({app,page})=>{
  await openControlled(page,app.url);
  const doc=await fixture(page,"Language AUTO",true);
  await importWorkout(page,doc);
  const card=await expandCard(page,doc.name);
  await expect(card.locator(".dash-exercise-toggle")).toContainText("Bench Press");
  await chooseLanguage(page,"Čeština");
  await openTraining(page);
  const changed=await expandCard(page,doc.name);
  await changed.getByRole("button",{name:"AUTO",exact:true}).click();
  await page.getByRole("button",{name:"Technika cviku",exact:true}).click();
  const dialog=page.getByRole("dialog",{name:"Technika cviku"});
  await expect(dialog.getByRole("heading",{name:"Tlaky s velkou činkou na rovné lavici"})).toBeVisible();
  await expect(dialog.getByText(/Vodorovný tlakový pohyb/)).toBeVisible();
  await expect(dialog.getByText("Fitko Plus",{exact:true})).toBeVisible();
  await expect(dialog.locator("img").first()).toBeVisible();
 });
});

async function expectModules(row:Locator,keys:string[]){
 await expect(row).toBeVisible();
 const icons=row.locator("[data-plus-module]");
 await expect.poll(()=>icons.evaluateAll(nodes=>nodes.map(n=>n.getAttribute("data-plus-module")))).toEqual(keys);
 for(const icon of await icons.all()){
  await expect(icon).toBeVisible();
  await expect(icon).toHaveAccessibleName(/.+/);
  expect(await icon.evaluate(el=>!el.matches("button,a,[tabindex]"))).toBe(true);
 }
}

test("V3.5 compact indicators reflect actual content before opening guides",async({app,page,context})=>{
 await page.setViewportSize({width:320,height:568});
 await openControlled(page,app.url);
 await context.setOffline(true);
 await library(page);
 const search=page.getByRole("searchbox",{name:"Vyhledat cvik"});
 const exercise=page.locator("details.library-exercise");
 const bench=exercise.filter({hasText:"Tlaky s velkou činkou na rovné lavici"}).first();
 const summary=bench.locator("summary");
 await expectModules(summary,["language","technique","media"]);
 const icon=await summary.locator("[data-plus-module]").first().boundingBox();
 const titleBottom=await summary.getByText("Tlaky s velkou činkou na rovné lavici",{exact:true}).evaluate(el=>{
  // Measure only the title text. Its parent also contains the icons.
  const range=document.createRange();
  range.selectNodeContents(el.firstChild!);
  return range.getBoundingClientRect().bottom;
 });
 expect(icon!.y).toBeGreaterThanOrEqual(titleBottom-1);
 expect(icon!.width).toBeLessThanOrEqual(22);
 await expect(summary.getByText("PLUS",{exact:true})).toHaveCount(0);
 await search.fill("fedb_kneeling_hip_flexor");
 await expectModules(exercise.first().locator("summary"),["language","technique"]);
 await search.fill("fedb_iron_cross");
 const iron=exercise.filter({has:page.getByText("Železný kříž",{exact:true})});
 await expectModules(iron.locator("summary"),["language"]);
 await search.fill("fitko_db_overhead_press");
 await expectModules(exercise.first().locator("summary"),["technique","media"]);
 await search.fill("fitko_lunge");
 await expectModules(exercise.first().locator("summary"),["technique"]);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(320);
});

test("V3.5 independent media, technique and language imports compose offline and survive backup",async({app,page,context})=>{
 test.setTimeout(60000);
 await openControlled(page,app.url);
 const ex={id:"test_independent",name:{en:"Private exercise"},description:{en:"Original base."},common_dimensions:[["reps"]]};
 const lib={openset_version:"1.2",type:"exercise_library",id:"private_modules",version:"1.0.0",name:"Private modules",provider:"Test",license:"MIT",exercises:[ex]};
 await importWorkout(page,lib);
 await context.setOffline(true);
 const row=page.locator("details.library-exercise").first();
 const summary=row.locator("summary");
 async function openPrivate(){
  await library(page);
  await page.getByRole("button",{name:"Knihovna",exact:true}).click();
  await page.getByRole("option",{name:/Private modules/}).click();
  await expect(page.getByText(/1 z 1 cviků/)).toBeVisible();
 }
 await openPrivate();
 await expectModules(summary,[]);
 await page.getByText("Správa Plus balíčků",{exact:true}).click();
 const input=page.getByLabel("Importovat Plus");
 const target={libraryId:lib.id,libraryVersion:lib.version,exerciseId:ex.id,fingerprint:await exerciseFingerprint(ex)};
 const base={format:"fitko-plus",version:"1.1.0",revision:1,target,author:"Test",license:"MIT",review:{status:"unreviewed"},sources:[],assets:[]};
 const png=Buffer.from(await page.evaluate(()=>{
  const canvas=document.createElement("canvas");
  canvas.width=canvas.height=8;
  canvas.getContext("2d")!.fillRect(0,0,8,8);
  return canvas.toDataURL("image/png").split(",")[1];
 }),"base64");
 const asset={id:"picture",path:"assets/picture.png",mime:"image/png",bytes:png.length,sha256:createHash("sha256").update(png).digest("hex"),alt:"Sample phase",license:"MIT",credit:"Test",width:8,height:8};
 const bytes=await encodeFitPlus({...base,id:"sample_media",assets:[asset],locales:{en:{illustrations:[{caption:"First phase",kind:"detail",media:{assetId:asset.id,alt:asset.alt}}]}}},new Map([[asset.path,png]]));
 await input.setInputFiles({name:"media.fitplus",mimeType:"application/zip",buffer:Buffer.from(bytes)});
 await expectModules(summary,["media"]);
 await summary.click();
 const image=row.getByRole("img",{name:"Sample phase"});
 await expect(image).toBeVisible();
 await expect(row).toContainText("First phase");
 await expect(row).toContainText("Original base.");
 await expect(row.getByText("Příprava",{exact:true})).toHaveCount(0);
 async function add(id:string,locales:unknown){
  await input.setInputFiles({name:id+".json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify({...base,id,locales}))});
  await expect(page.getByText(new RegExp(id+" · revize 1"))).toBeVisible();
 }
 await add("sample_translation",{cs:{translation:{name:"Soukromý pohyb",description:"Český základ.",aliases:["Zkušební název"]}}});
 await expectModules(summary,["language","media"]);
 await expect(summary).toContainText("Soukromý pohyb");
 await expect(row).toContainText("Český základ.");
 await expect(image).toBeVisible();
 await add("sample_technique",{en:{setup:"Detailed instructions.",mistakes:[{mistake:"Sample mistake",correction:"Sample correction"}]}});
 await expectModules(summary,["language","technique","media"]);
 await expect(row).toContainText("Detailed instructions.");
 await expect(row).toContainText("Sample correction");
 await expect(image).toBeVisible();
 await page.getByRole("searchbox",{name:"Vyhledat cvik"}).fill("zkusebni nazev");
 await expect(summary).toContainText("Soukromý pohyb");
 const saved=await backup(page);
 expect(saved.snapshot.libraries[0].library).toEqual(lib);
 expect(saved.snapshot.plus).toHaveLength(3);
 await page.getByLabel("Importovat zálohu OpenSet").setInputFiles({name:"snapshot.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(saved))});
 await confirmApp(page,"Nahradit data");
 await expect(page.getByText("Záloha obnovena.",{exact:true})).toBeVisible();
 await page.reload();
 await openPrivate();
 await expectModules(summary,["language","technique","media"]);
 await summary.click();
 await expect(row).toContainText("Český základ.");
 await expect(row).toContainText("Detailed instructions.");
 await expect(image).toBeVisible();
});

test("AUTO from catalog accepts a manual set, pauses in settings and requires confirmation for summary",async({app,page})=>{
 await openControlled(page,app.url);
 await page.evaluate(()=>localStorage.setItem("fitko-auto-settings-v1",JSON.stringify({prepareSeconds:0,resumeSeconds:0,sound:false,voice:false,vibration:false,wakeLock:false,countdown:false})));
 const doc=await fixture(page,"Pauza po sérii");
 Object.assign(doc.blocks[0].series[0].exercises[0].sets[0],{rest_after:{type:"fixed",value:60,unit:"s"}});
 await importWorkout(page,doc);
 const card=await expandCard(page,doc.name);
 await card.getByRole("button",{name:"AUTO",exact:true}).click();
 const player=page.locator(".auto-player");
 const click=async(name:string)=>player.getByRole("button",{name,exact:true}).click();
 await page.setViewportSize({width:320,height:568});
 await page.addStyleTag({content:"html {font-size:125% !important}"});
 for(const label of ["Spustit","Pozastavit","Pokračovat"]){
  const skip=player.getByRole("button",{name:"Přeskočit",exact:true}).locator("span");
  expect(await skip.evaluate(el=>el.clientHeight/parseFloat(getComputedStyle(el).lineHeight))).toBeLessThan(1.1);
  await click(label);
 }
 await expect(player.locator(".auto-status")).toHaveText("Ruční zápis");
 await record(page);
 await expect(player.locator(".auto-status")).toHaveText("Odpočinek");
 await click("Nastavení AUTO");
 await click("Zavřít nastavení");
 await expect(player.locator(".auto-status")).toHaveText("Pozastaveno");
 await click("Přejít k souhrnu");
 await confirmApp(page,"Přejít k souhrnu");
 await expect(player.getByText("1 dokončeno · 1 přeskočeno")).toBeVisible();
 await expect(player.getByRole("button",{name:"Uložit trénink",exact:true})).toBeVisible();
});

test("returning to the workout form preserves a separate JSON draft and protects it against overwrite",async({app,page})=>{
 await openControlled(page,app.url);
 await openTraining(page);
 await openAdvancedFilters(page);
 const click=async(name:string)=>page.getByRole("button",{name,exact:true}).click();
 await click("Nový trénink");
 const name=page.getByRole("textbox",{name:"Název",exact:true});
 await name.fill("Plán z formuláře");
 await page.getByRole("searchbox",{name:"Vyhledat cvik"}).fill("bench_press");
 await click("Cvik 1");
 await page.getByRole("option",{name:"Tlaky s velkou činkou na rovné lavici",exact:true}).click();
 await click("Pokročilé možnosti");
 await click("Vytvořit JSON z formuláře");
 const json=page.getByRole("textbox",{name:"OpenSet JSON"});
 const doc=JSON.parse(await json.inputValue());
 expect(doc.name).toBe("Plán z formuláře");
 doc.name="Plán z JSON";
 await json.fill(JSON.stringify(doc));
 await click("Zpět k formuláři");
 await confirmApp(page,"Vrátit se k formuláři");
 await expect(name).toHaveValue("Plán z formuláře");
 await click("Pokročilé možnosti");
 await click("Vytvořit JSON z formuláře");
 await expect(page.getByRole("dialog",{name:"Nahradit rozpracovaný JSON?"})).toBeVisible();
 await page.keyboard.press("Escape");
 await click("Pokračovat v rozpracovaném JSON");
 await expect(json).toHaveValue(JSON.stringify(doc));
 await click("Uložit trénink");
 await trainingCard(page,doc.name);
 await expect(page.locator(".training-catalog-card")).toHaveCount(1);
});
