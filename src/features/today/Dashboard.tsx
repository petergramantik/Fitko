import { resetPlans, resetLightDay } from "../../data/ttReset";
import { currentHealth } from "../../engine/currentHealth";
import { useState } from "react";
import {
  Activity,
  ArrowRight,
  CalendarDays,
  ClipboardCheck,
  Dumbbell,
} from "lucide-react";
import {
  activityLabel,
  occurrenceStatuses,
  projectCalendar,
} from "../../domain/calendar";
import type { DailyCheckin, Data } from "../../domain/data";
import { addDays, fmt } from "../../domain/date";
import { recommend } from "../../engine/recommendation";

type Props = {
  date: string;
  data: Data;
  write: (update: (current: Data) => Data) => Promise<boolean>;
  start: (id: string) => void;
  resume: () => void;
  calendar: () => void;
  startTimed: (id: string) => Promise<void>;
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

export function Dashboard({
  date,
  data,
  write,
  start,
  resume,
  calendar,
  startTimed,
}: Props) {
  const entries = projectCalendar(
    data.events,
    data.sessions,
    addDays(date, -7),
    addDays(date, 14),
  );
  const checkin = data.checkins?.find((entry) => entry.date === date);
  const recommendation = recommend(data, entries, date, checkin);
  const today = entries.filter(
    (entry) => entry.date === date && entry.status !== "cancelled",
  );
  const activeWorkouts = data.workouts.filter((workout) => !workout.archived);
  const next = entries
    .filter(
      (entry) =>
        entry.date > date &&
        (entry.status === "planned" || entry.status === "confirmed"),
    )
    .slice(0, 3);
  return (
    <section className="page-section dashboard">
      <header className="welcome">
        <p className="eyebrow">
          {new Date(date + "T12:00:00").toLocaleDateString("cs-CZ", {
            weekday: "long",
            day: "numeric",
            month: "long",
          })}
        </p>
        <h1>Dnes</h1>
      </header>
      <article
        className={
          recommendation.caution
            ? "panel recommendation caution"
            : "panel recommendation"
        }
      >
        <div className="panel-head">
          <h2>Doporučení</h2>
          <Activity size={20} aria-hidden="true" />
        </div>
        <h3>{recommendation.title}</h3>
        <p>{recommendation.details}</p>
        {recommendation.source && (
          <p className="muted">
            <a href={recommendation.source} target="_blank" rel="noreferrer">
              Zdroj doporučení
            </a>
          </p>
        )}
        {data.draft || data.timedDraft ? (
          <button className="primary" onClick={resume}>
            <Dumbbell size={17} /> Pokračovat v tréninku
          </button>
        ) : (
          recommendation.planId && (
            <button
              className="primary"
              onClick={() => start(recommendation.planId!)}
            >
              <Dumbbell size={17} /> Spustit doporučený trénink
            </button>
          )
        )}
      </article>
      <article className="panel">
        <h2>Stolní tenis – individuální příprava</h2>
        <p>Technika BH, uvolnění úchopu a dynamika nohou bez stolu.</p>
        {resetLightDay(data,date) && <p className="guide-focus">Dnes se doporučuje lehká varianta kvůli sportu nebo únavě.</p>}
        {resetPlans(data).map(plan => {
          const done = data.sessions.some(s => s.date === date && s.workoutId === plan.id && s.timedActivity && s.timedActivity.completedIntervals === s.timedActivity.totalIntervals);
          const health = currentHealth(data,date);
          const light = plan.id.endsWith("-light");
          const foot = plan.id.includes("-foot");
          const fullFoot = [1,4,6].includes(new Date(date+"T12:00:00").getDay());
          const reason = health.ill ? "Nemoc – doporučen odpočinek" : health.areas.size ? "Aktivní zdravotní omezení" : !light && (resetLightDay(data,date) || (foot && !fullFoot)) ? "Doporučena lehká varianta" : undefined;
          return <details key={plan.id} className="exercise-guide" style={reason ? {opacity:0.72} : undefined}>
            <summary><span>{plan.name}</span><small>{done ? "Splněno · lze opakovat" : reason ?? (light ? "Lehká varianta" : "Technický trénink")}</small></summary>
            {reason && <p className="guide-focus">{reason}. Trénink lze otevřít i přes doporučení.</p>}
            <ol className="timed-moves">{plan.steps.map((step,i)=><li key={i}><b>{step.title} · {step.seconds} s</b><p>{step.instruction}</p></li>)}</ol>
            <button className="primary small" onClick={()=>void startTimed(plan.id)}>{data.draft || data.timedDraft ? "Otevřít rozpracovaný trénink" : reason ? "Přesto zahájit" : "Zahájit trénink"}</button>
          </details>;
        })}
      </article>
      <Checkin key={date} date={date} existing={checkin} write={write} />
      <article className="panel">
        <div className="panel-head">
          <h2>Dnešní aktivity</h2>
          <CalendarDays size={20} aria-hidden="true" />
        </div>
        {today.length ? (
          <ul className="dashboard-list">
            {today.map((entry) => (
              <li key={entry.id}>
                <b>{entry.title}</b>
                <small>
                  {occurrenceStatuses[entry.status]} ·{" "}
                  {activityLabel(entry.kind)}
                </small>
              </li>
            ))}
          </ul>
        ) : (
          <p className="muted">
            Pro dnešek nejsou naplánované ani uložené aktivity.
          </p>
        )}
        <h3>Nadcházející aktivity</h3>
        {next.length ? (
          <ul className="dashboard-list">
            {next.map((entry) => (
              <li key={entry.id}>
                <b>{entry.title}</b>
                <small>
                  {fmt(entry.date)} · {occurrenceStatuses[entry.status]}
                </small>
              </li>
            ))}
          </ul>
        ) : (
          <p className="muted">V příštích 14 dnech není evidovaný plán.</p>
        )}
        <button className="text-button" onClick={calendar}>
          Otevřít kalendář <ArrowRight size={16} />
        </button>
      </article>
      {!data.draft && (
        <article className="panel workout-panel">
          <div className="panel-head">
            <h2>Vybrat silový plán</h2>
            <Dumbbell size={20} aria-hidden="true" />
          </div>
          {activeWorkouts.map((workout) => (
            <button
              key={workout.id}
              className="choice"
              disabled={!workout.exercises.length}
              onClick={() => start(workout.id)}
            >
              <span>
                <b>{workout.name}</b>
                <small>Počet cviků {workout.exercises.length}</small>
              </span>
              <ArrowRight size={18} aria-hidden="true" />
            </button>
          ))}
          {!activeWorkouts.length && (
            <p className="muted">Nový plán vytvoříš na kartě Trénink.</p>
          )}
        </article>
      )}
    </section>
  );
}
