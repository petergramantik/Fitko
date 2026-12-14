import { useMemo, useState } from "react";
import {usePortableActivity} from "../../domain/usePortableActivity";
import { PortableHistory } from "./PortableHistory";
import { BarChart3, Trash2 } from "lucide-react";
import { fmtNumber, TrendChart } from "../../components/TrendChart";
import {projectWithPortable} from "../../domain/fitkoActivity";
import { timedLabels, type Occurrence, occurrenceStatuses } from "../../domain/calendar";
import { TrainingIcon } from "../../components/TrainingIcon";
import type { Data } from "../../domain/data";
import { fmt } from "../../domain/date";
import {
  collectExerciseLogs,
  exercisePoints,
  recentWeeks,
  type ExerciseMetric,
} from "../../domain/progress";
import { describeSet, loadLabels } from "../../domain/training";
import { BodyProgress } from "./BodyProgress";

type Props = {
  data: Data;
  date: string;
  write: (update: (data: Data) => Data) => Promise<boolean>;
  onActivity:(entry:Occurrence)=>void;
};
const metricLabel = {
  weight: "Nejvyšší zátěž",
  reps: "Nejvíc opakování v sérii",
  volume: "Pracovní objem",
};

export function ProgressPage({ data, date, write, onActivity }: Props) {
  const groups = useMemo(
    () => collectExerciseLogs(data.sessions),
    [data.sessions],
  );
  const [exercise, setExercise] = useState("");
  const [unitChoice, setUnitChoice] = useState("");
  const [metricChoice, setMetricChoice] = useState<ExerciseMetric>("weight");
  const selected = groups.get(exercise) ?? groups.values().next().value;
  const units = [
    ...new Set(selected?.samples.map((sample) => sample.unit) ?? []),
  ];
  const unit = units.find((option) => option === unitChoice) ?? units[0];
  const weightAvailable = unit !== "bodyweight" && unit !== "unmeasured";
  const repetitionUnit = selected?.samples
    .flatMap((sample) => sample.sets)
    .find((set) => set.repetitionUnit)?.repetitionUnit;
  const repetitionMetric =
    repetitionUnit === "seconds"
      ? "Nejdelší výdrž"
      : repetitionUnit === "steps"
        ? "Nejvíc kroků v sérii"
        : metricLabel.reps;
  const volumeAvailable =
    !repetitionUnit &&
    (unit === "total" || unit === "per-hand" || unit === "landmine-plates");
  const metric =
    !weightAvailable || (metricChoice === "volume" && !volumeAvailable)
      ? "reps"
      : metricChoice;
  const points =
    selected && unit ? exercisePoints(selected.samples, unit, metric) : [];
  const label =
    metric === "weight" && unit === "assistance"
      ? "Nejnižší asistence"
      : metric === "reps"
        ? repetitionMetric
        : metricLabel[metric];
  const legend =
    metric === "reps"
      ? repetitionUnit === "seconds"
        ? "s"
        : repetitionUnit === "steps"
          ? "kroků"
          : "op."
      : metric === "volume"
        ? `${unit === "total" || unit === "per-hand" || unit === "landmine-plates" ? loadLabels[unit] : "kg"} × op.`
        : unit === "legacy"
          ? "kg podle staršího zápisu"
          : unit
            ? loadLabels[unit]
            : "kg";
  const record = points.length
    ? metric === "weight" && unit === "assistance"
      ? Math.min(...points.map((point) => point.value))
      : Math.max(...points.map((point) => point.value))
    : undefined;
  const portable=usePortableActivity();
  const weeks = recentWeeks(data, date,portable.occurrences);
  const firstDate=data.events.reduce((min,event)=>[event.date,...Object.values(event.overrides??{}).map(o=>o.date??event.date)].reduce((a,b)=>a<b?a:b,min),date);
  const activityHistory=projectWithPortable(data,portable.occurrences,firstDate,date).filter(e=>e.event&&!e.session&&!e.portableRunId&&(e.date<date||e.status==="completed"||e.status==="cancelled")).reverse();

  return (
    <section className="page-section progress-page">
      <h1>Progres</h1>{portable.error&&<p role="status">Přenosnou historii nelze načíst.</p>}<PortableHistory/>
      <article className="panel"><h2>Historie sportovních aktivit</h2>{!activityHistory.length&&<p className="muted">Zatím bez záznamů.</p>}{activityHistory.map(entry=><div className="history-card" key={entry.id}><TrainingIcon kind={entry.kind}/><div><b>{entry.title}</b><small>{fmt(entry.date)} · {entry.status==="planned"||entry.status==="confirmed"?"Čeká na doplnění":occurrenceStatuses[entry.status]}</small>{entry.actualDurationMin!==undefined&&<small>{entry.actualDurationMin} min · RPE {entry.actualRpe??"–"}</small>}</div><button className="text-button" onClick={()=>onActivity(entry)}>{entry.status==="planned"||entry.status==="confirmed"?"Doplnit":"Upravit"}</button></div>)}</article>
      <article className="panel">
        <div className="panel-head">
          <h2>Výkon po cvicích</h2>
          <BarChart3 size={20} aria-hidden="true" />
        </div>
        {selected ? (
          <>
            <div className="form-grid">
              <label>
                Cvik
                <select
                  value={
                    groups.has(exercise) ? exercise : groups.keys().next().value
                  }
                  onChange={(event) => {
                    setExercise(event.target.value);
                    setUnitChoice("");
                  }}
                >
                  {[...groups].map(([id, group]) => (
                    <option key={id} value={id}>
                      {group.name}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Jednotka zátěže
                <select
                  value={unit}
                  onChange={(event) => setUnitChoice(event.target.value)}
                >
                  {units.map((option) => (
                    <option key={option} value={option}>
                      {option === "legacy"
                        ? "Starší zápis"
                        : loadLabels[option]}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Sledovaná veličina
                <select
                  aria-label="Sledovaná veličina"
                  value={metric}
                  onChange={(event) =>
                    setMetricChoice(event.target.value as ExerciseMetric)
                  }
                >
                  {weightAvailable && (
                    <option value="weight">
                      {unit === "assistance"
                        ? "Nejnižší asistence"
                        : metricLabel.weight}
                    </option>
                  )}
                  <option value="reps">{repetitionMetric}</option>
                  {volumeAvailable && (
                    <option value="volume">{metricLabel.volume}</option>
                  )}
                </select>
              </label>
            </div>
            {record !== undefined && (
              <p>
                Nejlepší zaznamenaná hodnota{" "}
                <strong>
                  {fmtNumber(record)} {legend}
                </strong>
              </p>
            )}
            <TrendChart points={points} unit={legend} label={label} />
          </>
        ) : (
          <p className="muted">
            Po uložení tréninku se tu zobrazí výsledky za jednotlivé cviky.
          </p>
        )}
      </article>
      <article className="panel">
        <h2>Aktivity po týdnech</h2>
        <ul className="dashboard-list">
          {weeks.map((week) => (
            <li key={week.start}>
              <b>
                {fmt(week.start)} – {fmt(week.end)}
              </b>
              <small>
                {week.count} uložených aktivit · z toho {week.strength} silových
                {week.totalMinutes !== undefined &&
                  ` · ${fmtNumber(week.totalMinutes)} min z ${week.measured} aktivit`}
              </small>
            </li>
          ))}
        </ul>
      </article>
      <BodyProgress data={data} date={date} write={write} />
      <article className="panel">
        <h2>Historie tréninků</h2>
        {!data.sessions.length && <p className="muted">Zatím bez záznamů.</p>}
        {[...data.sessions]
          .sort((a, b) => b.date.localeCompare(a.date))
          .map((session) => (
            <section className="history-card" key={session.id}>
              <div>
                <b>
                  {session.timedActivity
                    ? (session.timedActivity.name ??
                      timedLabels[session.timedActivity.kind])
                    : (session.workoutSnapshot?.name ?? session.workoutId)}
                </b>
                <small>
                  {fmt(session.date)}
                  {session.snapshotInferred &&
                    " · názvy podle plánu při migraci"}
                </small>
                {session.timedActivity && (
                  <small>
                    {fmtNumber(session.durationMin ?? 0)} min
                    {" · "}
                    {session.timedActivity.completedIntervals}/
                    {session.timedActivity.totalIntervals} celých úseků
                    {session.rpe !== undefined && ` · RPE ${session.rpe}`}
                  </small>
                )}
                {session.timedActivity?.steps && (
                  <details className="exercise-guide">
                    <summary>
                      <span>Sestava při spuštění</span>
                    </summary>
                    <ol className="timed-moves">
                      {session.timedActivity.steps.map((step, index) => (
                        <li key={index}>
                          {step.title} · {step.seconds} s
                        </li>
                      ))}
                    </ol>
                  </details>
                )}
                {session.note && <p>{session.note}</p>}
                {Object.entries(session.logs).map(([id, sets]) => {
                  const ex = session.workoutSnapshot?.exercises.find(
                    (entry) => entry.id === id,
                  );
                  const description = sets
                    .filter((set) => set.weight || set.reps)
                    .map(describeSet)
                    .join(", ");
                  return (
                    description && (
                      <small className="log-line" key={id}>
                        {ex?.name ?? id}: {description}
                        {ex?.plannedName && ` · místo ${ex.plannedName}`}
                      </small>
                    )
                  );
                })}
              </div>
              <button
                className="icon-button"
                aria-label="Smazat trénink"
                onClick={() => {
                  if (confirm("Smazat uložený trénink?"))
                    void write((current) => ({
                      ...current,
                      sessions: current.sessions.filter(
                        (record) => record.id !== session.id,
                      ),
                    }));
                }}
              >
                <Trash2 size={17} />
              </button>
            </section>
          ))}
      </article>
    </section>
  );
}
