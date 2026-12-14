import {projectWithPortable} from "../../domain/fitkoActivity";
import {useLocalPlans} from "../../domain/useLocalPlans";
import {localPlanChoices} from "../../domain/localPlanRecommendations";
import {usePortableActivity} from "../../domain/usePortableActivity";
import { ResetChoices } from "../training/ResetChoices";
import { TrainingIcon } from "../../components/TrainingIcon";
import { resetLightDay } from "../../data/ttReset";
import { currentHealth } from "../../engine/currentHealth";
import { useState } from "react";
import {
  ClipboardCheck,
  Dumbbell,
} from "lucide-react";
import {
  activityLabel,
  occurrenceStatuses,
  type Occurrence,
} from "../../domain/calendar";
import type { DailyCheckin, Data } from "../../domain/data";
import { addDays } from "../../domain/date";
import { recommend } from "../../engine/recommendation";

type Props = {
  date: string;
  data: Data;
  write: (update: (current: Data) => Data) => Promise<boolean>;
  start: (id: string, entry?:Occurrence) => void;
  openActivity:(entry:Occurrence)=>void;
  resume: () => void;
  calendar: () => void;
  startTimed: (id: string) => Promise<void>;
  openPlans:()=>void;
  startPortable:(entry:Occurrence)=>void;
  startLocal?:(packageId:string,variantId:string)=>void;
};

function Checkin({
  date,
  existing,
  write,
}: {
  date: string;
  existing?: DailyCheckin;
  write: Props["write"];
}) {
  const [sleep, setSleep] = useState(existing?.sleepHours?.toString() ?? "");
  const [fatigue, setFatigue] = useState(existing?.fatigue?.toString() ?? "");
  const [pain, setPain] = useState<NonNullable<DailyCheckin["pain"]> | "">(
    existing?.pain ?? "",
  );
  const [area, setArea] = useState<NonNullable<DailyCheckin["painArea"]> | "">(
    existing?.painArea ?? "",
  );
  const [illness, setIllness] = useState(
    existing?.illness === undefined ? "" : String(existing.illness),
  );
  const [message, setMessage] = useState("");

  return (
    <form
      className="panel"
      onSubmit={async (event) => {
        event.preventDefault();
        const current: DailyCheckin = {
          date,
          sleepHours: sleep === "" ? undefined : Number(sleep),
          fatigue: fatigue === "" ? undefined : Number(fatigue),
          pain: pain || undefined,
          painArea:
            pain === "stable" || pain === "worse"
              ? area || undefined
              : undefined,
          illness: illness === "" ? undefined : illness === "true",
        };
        if (
          [sleep, fatigue, pain, illness].every((value) => value === "") ||
          (current.sleepHours !== undefined &&
            (!Number.isFinite(current.sleepHours) ||
              current.sleepHours < 0 ||
              current.sleepHours > 24))
        ) {
          setMessage("Vyplň alespoň jeden údaj a zkontroluj délku spánku.");
          return;
        }
        const saved = await write((data) => ({
          ...data,
          checkins: [
            ...(data.checkins ?? []).filter((entry) => entry.date !== date),
            current,
          ],
        }));
        if (saved) setMessage("Denní stav uložen.");
      }}
    >
      <div className="panel-head">
        <h2>Denní stav</h2>
        <ClipboardCheck size={20} aria-hidden="true" />
      </div>
      <div className="form-grid">
        <label>
          Spánek (h)
          <input
            type="number"
            min="0"
            max="24"
            step="any"
            inputMode="decimal"
            placeholder="Neuvedeno"
            value={sleep}
            onChange={(event) => setSleep(event.target.value)}
          />
        </label>
        <label>
          Únava
          <select
            value={fatigue}
            onChange={(event) => setFatigue(event.target.value)}
          >
            <option value="">Neuvedena</option>
            <option value="1">1 · nízká</option>
            <option value="2">2 · mírná</option>
            <option value="3">3 · střední</option>
            <option value="4">4 · vysoká</option>
            <option value="5">5 · velmi vysoká</option>
          </select>
        </label>
        <label>
          Bolest
          <select
            value={pain}
            onChange={(event) => setPain(event.target.value as typeof pain)}
          >
            <option value="">Neuvedena</option>
            <option value="none">Bez bolesti</option>
            <option value="stable">Přítomná, nezhoršuje se</option>
            <option value="worse">Nová nebo horší</option>
          </select>
        </label>
        {(pain === "stable" || pain === "worse") && (
          <label>
            Oblast bolesti
            <select
              value={area}
              onChange={(event) => setArea(event.target.value as typeof area)}
            >
              <option value="">Neuvedena</option>
              <option value="shoulder">Rameno</option>
              <option value="back">Záda</option>
              <option value="lower">Dolní končetiny</option>
              <option value="other">Jinde</option>
            </select>
          </label>
        )}
        <label>
          Nemoc
          <select
            value={illness}
            onChange={(event) => setIllness(event.target.value)}
          >
            <option value="">Neuvedena</option>
            <option value="false">Bez příznaků</option>
            <option value="true">Mám příznaky</option>
          </select>
        </label>
      </div>
      <button className="secondary" type="submit">
        Uložit denní stav
      </button>
      {message && (
        <p className="muted" role="status">
          {message}
        </p>
      )}
    </form>
  );
}

export function Dashboard({date,data,write,start,resume,startTimed,openActivity,openPlans,startPortable,startLocal}:Props) {
  const portable=usePortableActivity();
  const local=useLocalPlans();const unified=data.planFormat===2;
  const entries=projectWithPortable(data,portable.occurrences,addDays(date,-7),addDays(date,14));
  const checkin=data.checkins?.find(e=>e.date===date);
  const recommendation=recommend(data,entries,date,checkin);
  const health=currentHealth(data,date);
  const caution=!!recommendation.caution || (!unified&&resetLightDay(data,date)) || /Ponech rezervu|Zvaž lehčí|Doplň denní stav/.test(recommendation.title);
  const choices=unified?localPlanChoices(local.plans,portable.runs,entries,date,caution):[];
  const todayEntries=entries.filter(e=>e.date===date&&e.status!=="cancelled");
  const pending=todayEntries.filter(e=>e.status==="planned"||e.status==="confirmed");
  const completed=todayEntries.filter(e=>e.status==="completed");
  return <section className="page-section dashboard">
    <details className={"panel daily-status "+(caution?"status-caution":"status-ok")}>
      <summary>{health.ill?"Nemoc – doporučen odpočinek":health.areas.size?"Zdravotní omezení":recommendation.title==="Doplň denní stav"?"Doplň denní stav":caution?"Ponech rezervu":"Bez omezení"}</summary>
      <p><b>{recommendation.title}</b></p><p>{recommendation.details}</p>
      {recommendation.source&&<p><a href={recommendation.source} target="_blank" rel="noreferrer">Zdroj doporučení</a></p>}
      <Checkin key={date} date={date} existing={checkin} write={write}/>
    </details>
    {portable.error&&<p role="status">Přenosnou historii nelze načíst; doporučení ji nezohledňuje.</p>}{portable.active&&<button className="primary" onClick={openPlans}>Pokračovat v přenosném tréninku</button>}
    {(data.draft||data.timedDraft)&&<button className="primary" onClick={resume}><Dumbbell size={17}/> Pokračovat v tréninku</button>}
    {pending.map(entry=>{
      const workout=data.workouts.find(w=>w.id===entry.event?.workoutId&&!w.archived);
      return <article className="panel daily-activity" key={entry.id}>
        <div className="daily-activity-head"><TrainingIcon kind={entry.kind}/><div><h2>{entry.title}</h2><small>{[entry.time,entry.plannedDurationMin===undefined?undefined:entry.plannedDurationMin+" min",occurrenceStatuses[entry.status]].filter(Boolean).join(" · ")}</small></div></div>
        <button className="primary" onClick={()=>entry.event?.portablePlan?startPortable(entry):workout?.exercises.length?start(workout.id,entry):openActivity(entry)}> {entry.event?.portablePlan||workout?.exercises.length?"Zahájit trénink":"Otevřít aktivitu"}</button>
      </article>;
    })}
    {!unified&&recommendation.planId&&!pending.some(e=>e.event?.workoutId===recommendation.planId)&&!completed.some(e=>e.kind==="strength")&&<article className="panel daily-activity"><div className="daily-activity-head"><TrainingIcon kind="strength"/><div><h2>{data.workouts.find(w=>w.id===recommendation.planId)?.name??"Silový trénink"}</h2><small>Doporučený trénink</small></div></div><button className="primary" onClick={()=>start(recommendation.planId!)}>Zahájit trénink</button></article>}
    {!unified&&(["bh","foot"] as const).map(group=><article key={group} className="panel daily-activity"><div className="daily-activity-head"><TrainingIcon kind={group==="bh"?"table-tennis":"footwork"}/><div><h2>{group==="bh"?"BH Reset":"Footwork Reset"}</h2><small>Individuální příprava · {resetLightDay(data,date)?"doporučena lehká varianta":"pravidelný trénink"}</small></div></div><details><summary>Vybrat variantu</summary><ResetChoices data={data} date={date} start={startTimed} group={group}/></details></article>)}
    {unified&&local.error&&<p role="status">Místní plány nelze načíst.</p>}
    {unified&&choices.map(({plan,kind,variants})=><article key={plan.id} className="panel daily-activity"><div className="daily-activity-head"><TrainingIcon kind={kind}/><div><h2>{plan.manifest.plan.name}</h2><small>{caution?"Zvaž úpravu náročnosti":"Pravidelný místní plán"}</small></div></div>{variants.length===1?<button className="primary" onClick={()=>startLocal?.(plan.id,variants[0].id)}>Zahájit trénink</button>:<details><summary>Vybrat variantu</summary>{variants.map(v=><button key={v.id} className="secondary" onClick={()=>startLocal?.(plan.id,v.id)}>{v.name}</button>)}</details>}</article>)}
    {completed.length>0&&<details className="panel"><summary>Absolvováno ({completed.length})</summary>{completed.map(e=><p key={e.id}>{e.title} · {activityLabel(e.kind)}</p>)}</details>}
  </section>;
}
