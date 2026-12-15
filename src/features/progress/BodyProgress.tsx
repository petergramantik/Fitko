import {AppSelectField,AppDateField,useAppConfirm} from "../../components/AppDialog";
import { lazy, Suspense, useMemo, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { fmtNumber, TrendChart } from "../../components/TrendChart";
import { validDate } from "../../dataValidation.js";
import type { BodyEntry, Data } from "../../domain/data";
import { fmt, uid } from "../../domain/date";
import {
  bodyEntries,
  bodyTrendSummary,
  bodyValues,
} from "../../domain/bodyComposition";
import {
  bodyMetrics,
  metricKeys,
  type BodyMetric,
} from "../../domain/bodyMetrics";
const BodyReportImport = lazy(() =>
  import("./BodyReportImport").then(({ BodyReportImport }) => ({
    default: BodyReportImport,
  })),
);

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
type NumericField = keyof typeof measurementFields;
const fields = Object.keys(measurementFields) as NumericField[];
const empty = { weight: "", fat: "", muscle: "", waist: "", water: "" };

export function BodyProgress({ data, date, write }: Props) {
 const confirmAction=useAppConfirm();
  const [values, setValues] = useState(empty);
  const [day, setDay] = useState(date);
  const [note, setNote] = useState("");
  const [unit, setUnit] =
    useState<NonNullable<BodyEntry["muscleUnit"]>>("percent");
  const [metric, setMetric] = useState<BodyMetric>("weight");
  const [status, setStatus] = useState("");
  const [form, setForm] = useState(false);
  const [period, setPeriod] = useState("");
  const summary = useMemo(
    () => bodyTrendSummary(data, date, Number(period) || undefined),
    [data, date, period],
  );
  const options = metricKeys.filter(
    (key) =>
      ["weight", "fat", "muscleKg", "musclePercent", "water", "waist"].includes(
        key,
      ) || summary.series.some((trend) => trend.key === key),
  );
  const selection = options.includes(metric) ? metric : "weight";
  const current = summary.series.find((trend) => trend.key === selection);
  const entries = useMemo(() => bodyEntries(data).reverse(), [data]);
  const points =
    current?.points.map((point) => ({
      ...point,
      label: fmt(point.date) + (point.time ? " · " + point.time : ""),
    })) ?? [];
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
              <AppDateField
                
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
              <AppSelectField
                value={unit}
                onChange={(event) => setUnit(event.target.value as typeof unit)}
              >
                <option value="percent">%</option>
                <option value="kg">kg</option>
              </AppSelectField>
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
      <Suspense fallback={<p className="muted">Načítám import měření…</p>}>
        <BodyReportImport write={write} />
      </Suspense>
      {summary.series.length > 0 && (
        <details className="exercise-guide">
          <summary>
            <span>Aktuální hodnoty</span>
          </summary>
          <dl className="body-latest">
            {summary.series.map(({ key, label, unit, latest }) => (
              <div key={key}>
                <dt>{label}</dt>
                <dd>
                  <b>
                    {fmtNumber(latest.value)} {unit}
                  </b>{" "}
                  <small>
                    {fmt(latest.date)}
                    {latest.time && " · " + latest.time}
                  </small>
                </dd>
              </div>
            ))}
          </dl>
        </details>
      )}
      <div className="form-grid body-trend-options">
        <label>
          Metrika těla
          <AppSelectField
            aria-label="Metrika těla"
            value={selection}
            onChange={(event) => setMetric(event.target.value as BodyMetric)}
          >
            {options.map((key) => (
              <option value={key} key={key}>
                {bodyMetrics[key].label} ({bodyMetrics[key].unit})
              </option>
            ))}
          </AppSelectField>
        </label>
        <label>
          Období trendu
          <AppSelectField
            value={period}
            onChange={(event) => setPeriod(event.target.value)}
          >
            <option value="">Celá historie</option>
            <option value="28">Poslední 4 týdny</option>
            <option value="84">Posledních 12 týdnů</option>
          </AppSelectField>
        </label>
      </div>
      {current && (
        <p>
          Poslední měření{" "}
          <b>
            {fmtNumber(current.latest.value)} {current.unit}
          </b>
          {" · "}
          {fmt(current.latest.date)}
          {current.latest.time && " · " + current.latest.time}
        </p>
      )}
      {current?.change ? (
        <p className="muted">
          Změna {current.change.delta > 0 ? "+" : ""}
          {fmtNumber(current.change.delta)} {current.change.unit}
          {" · "}
          {fmt(current.change.from.date)} až {fmt(current.change.to.date)}
          {" · "}
          {current.change.count} měření
        </p>
      ) : (
        !!current && (
          <p className="muted">
            Pro výpočet změny jsou potřeba dvě měření ve vybraném období.
          </p>
        )
      )}
      <TrendChart
        points={points}
        label={bodyMetrics[selection].label}
        unit={bodyMetrics[selection].unit}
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
                <b>
                  {fmt(entry.date)}
                  {entry.time && " · " + entry.time}
                </b>
                {entry.analysis && (
                  <small>
                    Import{" "}
                    {entry.analysis.format === "image"
                      ? "z obrázku"
                      : entry.analysis.format.toUpperCase()}
                  </small>
                )}
                {Object.entries(bodyValues(entry)).map(([key, value]) => {
                  const definition = bodyMetrics[key as BodyMetric];
                  return value === undefined ? null : (
                    <small key={key}>
                      {definition.label} {fmtNumber(value)} {definition.unit}
                    </small>
                  );
                })}
                {entry.note && <p>{entry.note}</p>}
              </div>
              {entry.id !== "baseline" && (
                <button
                  className="icon-button"
                  aria-label="Smazat měření"
                  onClick={async () => {
                    if (!await confirmAction("Smazat vybrané měření?",{accept:"Smazat"})) return;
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
