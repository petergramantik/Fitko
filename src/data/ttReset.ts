import type { Data, TimedPlan, TimedStep } from "../domain/data.ts";
import { projectCalendar } from "../domain/calendar.ts";
import { addDays } from "../domain/date.ts";

export const isReset = (id?: string) => !!id?.startsWith("tt-reset-");
const step = (title: string, seconds: number, instruction: string, phase: TimedStep["phase"] = "work"): TimedStep => ({ title, seconds, instruction, phase });
const repeat = (count: number, title: string, seconds: number, instruction: string): TimedStep[] =>
  Array.from({length: count}, () => [step(title, seconds, instruction), step("Pauza", 60-seconds, "Povol prsty, uvolni končetiny a klidně dýchej.", "rest")]).flat();

export function defaultResetPlans(data: Pick<Data, "sessions">): TimedPlan[] {
  const level = (id: string) => {
    const records = data.sessions.filter(s => s.workoutId === id && s.timedActivity && s.timedActivity.completedIntervals === s.timedActivity.totalIntervals).sort((a,b) => b.date.localeCompare(a.date)).slice(0, 7);
    return Math.min(4, 1 + Math.floor(records.filter(s => s.note.includes("Reset: dobrý")).length / 2));
  };
  const bh = level("tt-reset-bh"), foot = level("tt-reset-foot");
  const warm = [step("Mobilizace ruky",120,"Po 30 s: otevři a zavři dlaň, kroužení zápěstím, otáčení předloktí, protřepání. Bez bolesti.","warmup")];
  const grip = repeat(3,"Reset úchopu",45,"Drž pálku bezpečně, krátce ji mírně zpevni, pak povol palec a ukazovák. Netlač prsty trvale proti sobě.");
  const bhSteps = [...warm,...grip,...repeat(3,"Pomalý technický BH",45,"Jeden krátký pohyb za dvě sekundy. Kontakt před tělem, stabilní úhel, rychlý návrat a povolení prstů."),...repeat(3,"Rytmický BH",40,"Cílové tempo "+[40,50,60,75][bh-1]+" úderů/min. Nezvyšuj tlak prstů. Při tuhnutí zpomal nebo odpočívej."),...repeat(3,"Simulace zápasu",40,"Čtyři lehké BH, pátý svižnější, občas FH. Maximálně 70 % úsilí, nikdy silou přes ztuhlost."),step("Uvolnění",60,"Odlož pálku, protřepej ruku a jemně rozhýbej zápěstí.","cooldown")];
  const mobility = [step("Kotníky u stěny",60,"30 s na každou stranu, pata na zemi."),step("Kyčle 90/90",60,"Plynule překlápěj kolena v pohodlném rozsahu."),step("Přenášení váhy",60,"Široký postoj, měkká kolena, střídavě zatěžuj nohy."),step("Výpony",60,"Pružné kontrolované výpony, bez maximálního úsilí.")];
  const footSteps = [...mobility,...repeat(2,"Pogo / pružné kroky",20,"Nízké tiché poskoky nebo výpony bez skoku. Při těžkých nohách jen chůze."),...repeat(2,"Fast feet",40,"Rychlé drobné kroky v herním postoji, uvolněná ramena."),...repeat(2,"Boční přísuny",45,"Přísunné kroky mezi značkami, nekřiž nohy. Rozsah podle prostoru."),...repeat(2,"BH – FH – BH",45,"Přesun, stabilní pozice, stínový úder a návrat."),...repeat(2,"Falkenberg",45,"BH z BH, FH z BH, FH z FH a návrat. Malý rozsah."),...repeat(4,"Reakce na povel",40,"Reaguj na náhodný směr, krátký přesun, stínový úder a návrat. Úroveň "+foot+". Bez prudkých změn na kluzké podlaze."),step("Zklidnění",120,"Volná chůze, protřepání nohou a jemná mobilita.","cooldown")];
  return [
    {id:"tt-reset-bh",name:"BH Reset · 15 min",kind:"mobility",regular:true,group:"BH Reset",category:"table-tennis",steps:bhSteps},
    {id:"tt-reset-bh-light",name:"BH Reset · 5 min",kind:"mobility",regular:true,group:"BH Reset",category:"table-tennis",steps:[...warm,...grip]},
    {id:"tt-reset-foot",name:"Footwork Reset · 20 min",kind:"mobility",regular:true,group:"Footwork Reset",category:"footwork",steps:footSteps},
    {id:"tt-reset-foot-light",name:"Footwork Reset · 5 min",kind:"mobility",regular:true,group:"Footwork Reset",category:"footwork",steps:[...mobility,step("Lehká chůze",60,"Plynulá chůze a uvolnění.","cooldown")]},
  ];
}

export function resetPlans(data: Pick<Data, "sessions" | "timedPlans">): TimedPlan[] {
  const defaults=defaultResetPlans(data);
  return defaults.map(plan=>data.timedPlans?.find(p=>p.id===plan.id)??plan).filter(p=>!p.archived);
}

export function resetLightDay(data: Data, date: string) {
  const entries = projectCalendar(data.events,data.sessions,addDays(date,-1),addDays(date,1));
  const check = data.checkins?.find(c => c.date === date);
  return (check?.fatigue ?? 0) >= 4 || (check?.sleepHours ?? 8) < 6 ||
    entries.some(e => e.status !== "cancelled" && (
      (e.date === date && ["table-tennis","match","football","strength","dive"].includes(e.kind)) ||
      (e.date > date && ["match","dive"].includes(e.kind)) ||
      (e.date < date && e.status === "completed" && (e.actualRpe ?? 0) >= 7)
    ));
}
