import type { Occurrence } from "../domain/calendar.ts";
import { sessionLoad } from "../domain/calendar.ts";
import type { DailyCheckin, Data } from "../domain/data.ts";
import { addDays } from "../domain/date.ts";
import { currentHealth } from "./currentHealth.ts";
import { nearDive, prepareWorkout, strengthWeek } from "./weekly.ts";

export const sources = {
  resistance: "https://pubmed.ncbi.nlm.nih.gov/41843416/",
  sessionRpe: "https://pubmed.ncbi.nlm.nih.gov/11708692/",
  diving:
    "https://dan.org/health-medicine/health-resources/diseases-conditions/juggling-physical-exercise-and-diving/",
  pain: "https://www.nhs.uk/symptoms/shoulder-pain/",
};

type Recommendation = {
  title: string;
  details: string;
  planId?: string;
  caution?: boolean;
  source?: string;
};

export function recommend(
  data: Data,
  entries: Occurrence[],
  now: string,
  checkin?: DailyCheckin,
): Recommendation {
  const yesterday = addDays(now, -1);
  const tomorrow = addDays(now, 1);
  const health = currentHealth(data, now, checkin);
  if (health.ill) {
    return {
      title: "Odlož silový trénink",
      details: "V denním stavu nebo zdravotních záznamech je uvedená nemoc.",
      caution: true,
    };
  }
  if (checkin?.pain === "worse") {
    return {
      title: "Přeruš cvik, který bolest zhoršuje",
      details:
        "V denním stavu je zhoršená bolest. Při přetrvávajících nebo zhoršujících se obtížích vyhledej odborné posouzení.",
      caution: true,
      source: sources.pain,
    };
  }
  const plannedStrength = entries.find(
    (entry) =>
      entry.date === now &&
      entry.kind === "strength" &&
      (entry.status === "planned" || entry.status === "confirmed"),
  );
  const dive = nearDive(
    entries,
    now,
    plannedStrength?.time,
    plannedStrength?.plannedDurationMin,
  );
  if (dive)
    return {
      title: "Zvaž přesun náročného tréninku",
      details:
        "V kalendáři je blízký ponor. DAN doporučuje vynechat intenzivní cvičení 24 hodin před a po ponoru. U aktivit bez času počítáme s celým dnem.",
      caution: true,
      source: sources.diving,
    };
  if (health.areas.size) {
    const context =
      checkin?.pain === "stable" && checkin.painArea === "shoulder"
        ? "Je uvedená bolest ramene. U tlaků, tahů a visů se řiď tím, které pohyby obtíže vyvolávají."
        : checkin?.pain === "stable" && checkin.painArea === "lower"
          ? "Je uvedená bolest dolních končetin. Přizpůsob cviky pro nohy i plánovanou sportovní zátěž."
          : "Je zaznamenané zdravotní omezení nebo bolest.";
    return {
      title: "Uprav pohyby podle omezení",
      details:
        context +
        " Vynech pohyb, který obtíže zhoršuje, a náročnost uprav ručně.",
      planId: strengthWeek(data, now).find(
        (entry) =>
          entry.day === now &&
          !entry.blocked &&
          prepareWorkout(entry.workout, data, now).exercises.length,
      )?.workout.id,
      caution: true,
      source: checkin?.painArea === "shoulder" ? sources.pain : undefined,
    };
  }
  if (
    entries.some(
      (entry) =>
        entry.kind === "strength" &&
        entry.date === now &&
        entry.status === "completed",
    )
  ) {
    return {
      title: "Silový trénink je dnes zaznamenaný",
      details:
        "Při plánování další zátěže zohledni dnešní trénink a aktuální stav.",
    };
  }
  const demanding = entries.find(
    (entry) =>
      (entry.date === now || entry.date === tomorrow) &&
      entry.kind !== "strength" &&
      (entry.status === "planned" || entry.status === "confirmed") &&
      (entry.kind === "match" || entry.plannedIntensity === "high"),
  );
  if (demanding)
    return {
      title: "Ponech rezervu na naplánovanou zátěž",
      details: `Dnes nebo zítra je v kalendáři ${demanding.title}. Zvaž kratší silový trénink nebo jiný termín.`,
    };
  if (
    !checkin ||
    checkin.fatigue === undefined ||
    checkin.sleepHours === undefined ||
    checkin.pain === undefined ||
    checkin.illness === undefined
  ) {
    return {
      title: "Doplň denní stav",
      details:
        "Pro doporučení chybí některé údaje o spánku, únavě, bolesti nebo nemoci.",
    };
  }
  const recent = entries.filter(
    (entry) =>
      entry.status === "completed" &&
      (entry.date === yesterday || entry.date === now),
  );
  const strenuous = recent.some(
    (entry) => (entry.actualRpe ?? 0) >= 7 || entry.actualIntensity === "high",
  );
  const strengthYesterday = recent.some(
    (entry) => entry.kind === "strength" && entry.date === yesterday,
  );
  if (
    checkin.fatigue >= 4 ||
    checkin.sleepHours < 6 ||
    strenuous ||
    strengthYesterday
  ) {
    const reasons = [
      ...(checkin.fatigue >= 4 ? ["vyšší únava"] : []),
      ...(checkin.sleepHours < 6 ? ["krátký spánek"] : []),
      ...(strenuous ? ["nedávná vysoká skutečná zátěž"] : []),
      ...(strengthYesterday ? ["včerejší silový trénink"] : []),
    ];
    return {
      title: "Zvaž lehčí trénink nebo přesun",
      details: `Důvody jsou ${reasons.join(", ")}. Podle stavu uber série nebo zátěž.`,
      source: sources.resistance,
    };
  }
  if(data.planFormat===2)return {title:plannedStrength?"Naplánovaný silový trénink":"Denní stav bez zjištěného omezení",details:plannedStrength?"Zohledni skutečnou náročnost naplánované aktivity.":"Vyber ze svých místních plánů nebo naplánuj další aktivitu.",source:sources.resistance};
  const prior = data.sessions
    .filter((s) => !s.timedActivity && s.date < now)
    .sort((a, b) => b.date.localeCompare(a.date));
  const preferred =
    prior.find((s) => s.workoutId === "A" || s.workoutId === "B")?.workoutId ===
    "A"
      ? "B"
      : "A";
  const planned = strengthWeek(data, now);
  const today = planned.find(
    (entry) => entry.day === now && entry.assigned?.status !== "completed",
  );
  if (planned.length && !today)
    return {
      title: "Dnes není silový trénink v týdenním rozvrhu",
      details: "Termíny osobních sestav najdeš v sekci Trenér.",
    };
  if (today)
    return {
      title: today.workout.name,
      details: [today.details, today.caution].filter(Boolean).join(" "),
      planId: today.workout.id,
      source: sources.resistance,
    };
  const choices = data.workouts.filter(
    (w) => !w.archived && w.exercises.length,
  );
  const plan = choices.find((w) => w.id === preferred) ?? choices[0];
  if (!plan)
    return {
      title: "Připrav silový plán",
      details: "Pro doporučení silového tréninku přidej plán s cviky.",
    };
  const recordedLoad = recent.some((entry) => sessionLoad(entry) !== undefined);
  return {
    title: `Zvaž ${plan.name}`,
    details:
      (prior.length
        ? "Návrh zohledňuje denní stav a poslední zaznamenané tréninky A/B."
        : "Návrh vychází z denního stavu a výchozího plánu.") +
      (recordedLoad ? "" : " Pro ověření nedávné zátěže chybí délka nebo RPE."),
    planId: plan.id,
    source: sources.resistance,
  };
}
