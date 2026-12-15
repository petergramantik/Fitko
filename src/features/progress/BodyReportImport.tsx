import {AppDateField,AppTimeField} from "../../components/AppDialog";
import { useState } from "react";
import { Upload } from "lucide-react";
import { validDate } from "../../dataValidation.js";
import { addBodyReports } from "../../domain/bodyComposition";
import {
  bodyMetrics,
  metricKeys,
  type BodyMetric,
  type BodyValues,
} from "../../domain/bodyMetrics";
import type { BodyEntry, Data } from "../../domain/data";
import { fmt, uid } from "../../domain/date";
import {
  parseReportMetric,
  structuredBodyReports,
  type BodyReport,
} from "./bodyReport";

type Draft = Omit<BodyReport, "values"> & {
  fields: Partial<Record<BodyMetric, string>>;
};
const draftOf = ({ values, ...report }: BodyReport): Draft => ({
  ...report,
  fields: Object.fromEntries(
    Object.entries(values).map(([key, value]) => [key, String(value)]),
  ),
});
const formatLabels = {
  image: "Report z obrázku",
  csv: "Datový soubor CSV",
  json: "Datový soubor JSON",
};

async function readFile(file: File, progress: (percent: number) => void) {
  if (!file.size || file.size > 12 * 1024 * 1024)
    throw Error("Vyber soubor do 12 MB.");
  const name = file.name.toLowerCase();
  if (/\.(?:csv|tsv|json)$/.test(name))
    return structuredBodyReports(
      await file.text(),
      name.endsWith(".json") ? "json" : "csv",
    );
  if (/\.(?:png|jpe?g|webp)$/.test(name)) {
    const { readReportImage } = await import("./bodyReportImage");
    return [await readReportImage(file, progress)];
  }
  throw Error("Vyber PNG, JPG, WebP, CSV nebo JSON.");
}

export function BodyReportImport({
  write,
}: {
  write: (update: (data: Data) => Data) => Promise<boolean>;
}) {
  const [reports, setReports] = useState<Draft[]>([]);
  const [allFields, setAllFields] = useState<number[]>([]);
  const [processing, setProcessing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [progress, setProgress] = useState(0);
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");

  const update = (index: number, change: Partial<Draft>) =>
    setReports((current) =>
      current.map((row, pos) => (pos === index ? { ...row, ...change } : row)),
    );

  async function load(file: File) {
    setProcessing(true);
    setProgress(0);
    setError("");
    setStatus("");
    setReports([]);
    setAllFields([]);
    try {
      const rows = (await readFile(file, setProgress)).map(draftOf);
      setReports(rows);
    } catch (failure) {
      setError(
        failure instanceof SyntaxError
          ? "Soubor JSON nemá platný formát."
          : failure instanceof Error
            ? failure.message
            : "Soubor se nepodařilo načíst.",
      );
    } finally {
      setProcessing(false);
    }
  }

  async function save() {
    setError("");
    const candidates: BodyEntry[] = [];
    for (const report of reports) {
      const values: BodyValues = {};
      for (const [key, raw] of Object.entries(report.fields) as [
        BodyMetric,
        string,
      ][]) {
        if (!raw.trim()) continue;
        const value = parseReportMetric(key, raw);
        if (value === undefined) {
          setError("Zkontroluj hodnotu pro " + bodyMetrics[key].label + ".");
          return;
        }
        values[key] = value;
      }
      if (
        !report.date ||
        !validDate(report.date) ||
        !Object.keys(values).length
      ) {
        setError(
          "Každé měření potřebuje platné datum a alespoň jednu hodnotu. Neúplný řádek můžeš vynechat.",
        );
        return;
      }
      candidates.push({
        id: uid(),
        date: report.date,
        time: report.time || undefined,
        note: "",
        analysis: {
          format: report.format,
          values,
          fingerprint: report.fingerprint,
        },
      });
    }
    setSaving(true);
    let result: ReturnType<typeof addBodyReports>["stats"] | undefined;
    try {
      const saved = await write((data) => {
        const batch = addBodyReports(data, candidates);
        result = batch.stats;
        return batch.data;
      });
      if (!result || (!saved && (result.added || result.updated))) {
        setError(
          "Import se nepodařilo uložit. Zkontroluj místní úložiště a zkus to znovu.",
        );
        return;
      }
      const notices = [
        result.added && "Přidáno " + result.added,
        result.updated && "Doplněno " + result.updated,
        result.duplicate && "Duplikáty přeskočeny " + result.duplicate,
        result.conflict &&
          "Ponecháno původní měření s odlišnou hodnotou ve stejný čas " +
            result.conflict,
      ].filter(Boolean);
      setStatus(notices.join(" · "));
      setReports([]);
      setAllFields([]);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="body-report-import">
      <div className="workout-actions">
        <label className="secondary small file-button">
          <Upload size={16} aria-hidden="true" /> Načíst report
          <input
            type="file"
            accept=".png,.jpg,.jpeg,.webp,.csv,.tsv,.json"
            aria-label="Načíst report tělesného složení"
            disabled={processing || saving}
            onChange={(event) => {
              const file = event.target.files?.[0];
              event.target.value = "";
              if (file) void load(file);
            }}
          />
        </label>
      </div>
      <p className="muted">
        Snímek reportu (PNG, JPG, WebP) nebo datový soubor (CSV, JSON).
        Zpracování probíhá v zařízení.
      </p>
      <details className="exercise-guide">
        <summary>
          <span>Formát datového souboru</span>
        </summary>
        <p>
          CSV potřebuje záhlaví, například{" "}
          <code>datum;cas;hmotnost_kg;tuk_pct</code>. JSON může obsahovat jeden
          objekt nebo pole měření s klíči <code>date</code>, <code>time</code> a
          hodnotami jako <code>weight</code>, <code>fat</code> či{" "}
          <code>skeletalMusclePercent</code>. Datum použij ve formátu RRRR-MM-DD
          nebo D. M. RRRR.
        </p>
      </details>
      {processing && (
        <p role="status">
          Načítám report v zařízení… {progress ? progress + " %" : ""}
        </p>
      )}
      {error && (
        <p className="guide-focus" role="alert">
          {error}
        </p>
      )}
      {status && <p role="status">{status}</p>}
      {!!reports.length && (
        <form
          onSubmit={(event) => {
            event.preventDefault();
            void save();
          }}
        >
          <h3>Kontrola importu</h3>
          <p className="muted">
            Porovnej načtené údaje s reportem. Zvýrazněné hodnoty potřebují
            zvláštní kontrolu.
          </p>
          {reports.map((report, index) => (
            <details
              key={index}
              className="exercise-guide"
              open={reports.length === 1 || !report.date}
            >
              <summary>
                <span>
                  {report.date ? fmt(report.date) : "Měření bez data"}
                  {report.time && " · " + report.time}
                </span>
                <small>{formatLabels[report.format]}</small>
              </summary>
              <div className="form-grid">
                <label>
                  Datum měření
                  <AppDateField
                    
                    required
                    value={report.date ?? ""}
                    onChange={(event) =>
                      update(index, { date: event.target.value || undefined })
                    }
                  />
                </label>
                <label>
                  Čas měření
                  <AppTimeField
                    
                    step={report.time?.length === 8 ? "1" : "60"}
                    value={report.time ?? ""}
                    onChange={(event) =>
                      update(index, { time: event.target.value || undefined })
                    }
                  />
                </label>
                {metricKeys
                  .filter(
                    (key) =>
                      allFields.includes(index) ||
                      report.fields[key] !== undefined ||
                      report.uncertain.includes(key),
                  )
                  .map((key) => (
                    <label
                      key={key}
                      className={
                        report.uncertain.includes(key)
                          ? "body-review-field"
                          : undefined
                      }
                    >
                      {bodyMetrics[key].label} ({bodyMetrics[key].unit})
                      <input
                        type="text"
                        inputMode="decimal"
                        value={report.fields[key] ?? ""}
                        onChange={(event) =>
                          update(index, {
                            fields: {
                              ...report.fields,
                              [key]: event.target.value,
                            },
                          })
                        }
                      />
                      {report.uncertain.includes(key) && (
                        <small>Zkontroluj podle reportu</small>
                      )}
                    </label>
                  ))}
              </div>
              <div className="workout-actions">
                {!allFields.includes(index) && (
                  <button
                    type="button"
                    className="text-button"
                    onClick={() => setAllFields([...allFields, index])}
                  >
                    Doplnit další hodnoty
                  </button>
                )}
                <button
                  type="button"
                  className="text-button"
                  onClick={() => {
                    setReports(reports.filter((_, pos) => index !== pos));
                    setAllFields(
                      allFields
                        .filter((pos) => pos !== index)
                        .map((pos) => (pos > index ? pos - 1 : pos)),
                    );
                  }}
                >
                  Vynechat měření
                </button>
              </div>
            </details>
          ))}
          <div className="workout-actions">
            <button className="primary" type="submit" disabled={saving}>
              Uložit import
            </button>
            <button
              className="text-button"
              type="button"
              disabled={saving}
              onClick={() => {
                setReports([]);
                setAllFields([]);
                setError("");
              }}
            >
              Zrušit import
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
