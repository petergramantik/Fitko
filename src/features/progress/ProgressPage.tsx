import { useMemo, useState } from "react";
import { BarChart3, Plus, Trash2 } from "lucide-react";
import { fmtNumber, TrendChart } from "../../components/TrendChart";
import { validDate } from "../../dataValidation.js";
import { timedLabels } from "../../domain/calendar";
import type { BodyEntry, Data } from "../../domain/data";
import { fmt, uid } from "../../domain/date";
import {
  collectExerciseLogs,
  exercisePoints,
  recentWeeks,
  type ExerciseMetric,
} from "../../domain/progress";
import { describeSet, loadLabels } from "../../domain/training";

type Props = {
  data: Data;
  date: string;
  write: (update: (data: Data) => Data) => Promise<boolean>;
};
const measurementFields = {
  weight: "Hmotnost (kg)",
  fat: "Tuk (%)",
  muscle: "Svaly",
  waist: "Pas (cm)",
  water: "Voda (%)",
};
const bodyMetrics = {
  weight: { name: "Hmotnost", unit: "kg" },
  fat: { name: "Tuk", unit: "%" },
  musclePercent: { name: "Svaly", unit: "%" },
  muscleKg: { name: "Svaly", unit: "kg" },
  waist: { name: "Pas", unit: "cm" },
  water: { name: "Voda", unit: "%" },
};
type BodyMetric = keyof typeof bodyMetrics;
type NumericField = keyof typeof measurementFields;
const fields = Object.keys(measurementFields) as NumericField[];
const empty = { weight: "", fat: "", muscle: "", waist: "", water: "" };
const metricLabel = {
  weight: "Nejvyšší zátěž",
  reps: "Nejvíc opakování v sérii",
  volume: "Pracovní objem",
};

function BodyProgress({ data, date, write }: Props) {
  const [values, setValues] = useState(empty);
  const [day, setDay] = useState(date);
  const [note, setNote] = useState("");
  const [unit, setUnit] =
    useState<NonNullable<BodyEntry["muscleUnit"]>>("percent");
  const [metric, setMetric] = useState<BodyMetric>("weight");
  const [status, setStatus] = useState("");
  const [form, setForm] = useState(false);
  const entries = [
    ...data.measurements.map((record) => ({
      ...record,
      muscleUnit: "percent" as const,
      legacy: true,
    })),
    ...(data.bodyEntries ?? []).map((record) => ({ ...record, legacy: false })),
  ].sort((a, b) => b.date.localeCompare(a.date));
  const points = entries.flatMap((entry) => {
    const value =
      metric === "muscleKg"
        ? entry.muscleUnit === "kg"
          ? entry.muscle
          : undefined
        : metric === "musclePercent"
          ? entry.muscleUnit === "percent"
            ? entry.muscle
            : undefined
          : metric === "water"
            ? "water" in entry
              ? entry.water
              : undefined
            : entry[metric];
    return value === undefined
      ? []
      : [{ date: entry.date, label: fmt(entry.date), value }];
  });
  return (
    <article className="panel">
      <div className="panel-head">
        <h2>Měření těla</h2>
        <button
          className="text-button"
          aria-expanded={form}
          onClick={() => {
            setStatus("");
            setForm(!form);
          }}
        >
          <Plus size={16} /> {form ? "Skrýt formulář" : "Přidat měření"}
        </button>
      </div>
      {form && (
        <form
          onSubmit={async (event) => {
            event.preventDefault();
            const numbers = Object.fromEntries(
              fields.map((field) => [
                field,
                values[field] === "" ? undefined : Number(values[field]),
              ]),
            ) as Record<NumericField, number | undefined>;
            const filled = fields.filter(
              (field) => numbers[field] !== undefined,
            );
            if (
              !validDate(day) ||
              !filled.length ||
              filled.some((field) => {
                const value = numbers[field]!;
                return (
                  !Number.isFinite(value) ||
                  value < 0 ||
                  ((field === "weight" || field === "waist") && value === 0) ||
                  ((field === "fat" ||
                    field === "water" ||
                    (field === "muscle" && unit === "percent")) &&
                    value > 100)
                );
              })
            ) {
              setStatus("Zkontroluj datum a vyplněné hodnoty.");
              return;
            }
            const entry: BodyEntry = {
              ...numbers,
              id: uid(),
              date: day,
              note,
              ...(numbers.muscle !== undefined && { muscleUnit: unit }),
            };
            if (
              await write((current) => ({
                ...current,
                bodyEntries: [...(current.bodyEntries ?? []), entry],
              }))
            ) {
              setValues(empty);
              setNote("");
              setForm(false);
              setStatus("Měření uloženo.");
            }
          }}
        >
          <div className="form-grid">
            <label>
              Datum měření
              <input
                type="date"
                required
                value={day}
                onChange={(event) => setDay(event.target.value)}
              />
            </label>
            {fields.map((field) => (
              <label key={field}>
                {measurementFields[field]}
                <input
                  type="number"
                  min="0"
                  step="any"
                  value={values[field]}
                  onChange={(event) =>
                    setValues({ ...values, [field]: event.target.value })
                  }
                />
              </label>
            ))}
            <label>
              Jednotka svalů
              <select
                value={unit}
                onChange={(event) => setUnit(event.target.value as typeof unit)}
              >
                <option value="percent">%</option>
                <option value="kg">kg</option>
              </select>
            </label>
          </div>
          <label className="stack-label">
            Poznámka k měření
            <textarea
              className="field"
              value={note}
              onChange={(event) => setNote(event.target.value)}
            />
          </label>
          <button className="primary" type="submit">
            Uložit měření
          </button>
        </form>
      )}
      {status && <p role="status">{status}</p>}
      <label className="stack-label">
        Metrika těla
        <select
          aria-label="Metrika těla"
          value={metric}
          onChange={(event) => setMetric(event.target.value as BodyMetric)}
        >
          {Object.entries(bodyMetrics).map(([key, definition]) => (
            <option value={key} key={key}>
              {definition.name} ({definition.unit})
            </option>
          ))}
        </select>
      </label>
      <TrendChart
        points={points}
        label={bodyMetrics[metric].name}
        unit={bodyMetrics[metric].unit}
      />
      {entries.length > 0 && (
        <details className="exercise-guide">
          <summary>
            <span>Záznamy měření</span>
          </summary>
          {entries.map((entry) => (
            <section
              className="history-card"
              key={String(entry.legacy) + entry.id}
            >
              <div>
                <b>{fmt(entry.date)}</b>
                {entry.weight !== undefined && (
                  <small>Hmotnost {fmtNumber(entry.weight)} kg</small>
                )}
                {entry.fat !== undefined && (
                  <small>Tuk {fmtNumber(entry.fat)} %</small>
                )}
                {entry.muscle !== undefined && (
                  <small>
                    Svaly {fmtNumber(entry.muscle)}{" "}
                    {entry.muscleUnit === "kg" ? "kg" : "%"}
                  </small>
                )}
                {entry.waist !== undefined && (
                  <small>Pas {fmtNumber(entry.waist)} cm</small>
                )}
                {"water" in entry && entry.water !== undefined && (
                  <small>Voda {fmtNumber(entry.water)} %</small>
                )}
                {entry.note && <p>{entry.note}</p>}
              </div>
              {entry.id !== "baseline" && (
                <button
                  className="icon-button"
                  aria-label="Smazat měření"
                  onClick={() => {
                    if (!confirm("Smazat vybrané měření?")) return;
                    void write((current) =>
                      entry.legacy
                        ? {
                            ...current,
                            measurements: current.measurements.filter(
                              (record) => record.id !== entry.id,
                            ),
                          }
                        : {
                            ...current,
                            bodyEntries: current.bodyEntries?.filter(
                              (record) => record.id !== entry.id,
                            ),
                          },
                    );
                  }}
                >
                  <Trash2 size={17} />
                </button>
              )}
            </section>
          ))}
        </details>
      )}
    </article>
  );
}

export function ProgressPage({ data, date, write }: Props) {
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
  const weeks = recentWeeks(data, date);

  return (
    <section className="page-section progress-page">
      <h1>Progres</h1>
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
