import {AppSelectField,AppDateField,useAppConfirm} from "../../components/AppDialog";
import { useState } from "react";
import { Download, Trash2 } from "lucide-react";
import { TrendChart, fmtNumber } from "../../components/TrendChart";
import { validDate } from "../../dataValidation.js";
import type { Data, NutritionDay } from "../../domain/data";
import { fmt, uid } from "../../domain/date";
import { energyBalance } from "../../domain/progress";
import { downloadBackup } from "../../storage/useLocalData";

const fields = {
  intakeKcal: "Příjem (kcal)",
  expenditureKcal: "Výdej (kcal)",
  proteinG: "Bílkoviny (g)",
  carbsG: "Sacharidy (g)",
  fatG: "Tuky (g)",
};
type NutritionField = keyof typeof fields;
const keys = Object.keys(fields) as NutritionField[];
type Metric = NutritionField | "balance";
const metrics = { ...fields, balance: "Energetická bilance (kcal)" };

function form(day: string, entry?: NutritionDay) {
  return {
    id: entry?.id,
    date: day,
    source: entry?.source ?? "",
    note: entry?.note ?? "",
    values: Object.fromEntries(
      keys.map((key) => [key, entry?.[key]?.toString() ?? ""]),
    ) as Record<NutritionField, string>,
  };
}

const safeCsv = (input: string) =>
  '"' +
  (/^\s*[=+@-]/.test(input) ? "'" + input : input).replaceAll('"', '""') +
  '"';

export function NutritionPage({
  data,
  date,
  write,
}: {
  data: Data;
  date: string;
  write: (update: (data: Data) => Data) => Promise<boolean>;
}) {
 const confirmAction=useAppConfirm();
  const [entry, setEntry] = useState(() =>
    form(
      date,
      data.nutrition.find((row) => row.date === date),
    ),
  );
  const [metric, setMetric] = useState<Metric>("balance");
  const [notice, setNotice] = useState("");
  const rows = [...data.nutrition].sort((a, b) => b.date.localeCompare(a.date));
  const points = rows.flatMap((row) => {
    const value = metric === "balance" ? energyBalance(row) : row[metric];
    return value === undefined
      ? []
      : [{ label: fmt(row.date), date: row.date, value }];
  });

  return (
    <section className="page-section">
      <h1>Výživa</h1>
      <form
        className="panel"
        onSubmit={async (event) => {
          event.preventDefault();
          const fields = Object.fromEntries(
            keys.map((key) => [
              key,
              entry.values[key] === "" ? undefined : Number(entry.values[key]),
            ]),
          ) as Record<NutritionField, number | undefined>;
          const filled = Object.values(fields).filter(
            (number): number is number => number !== undefined,
          );
          if (
            !validDate(entry.date) ||
            !filled.length ||
            filled.some((value) => !Number.isFinite(value) || value < 0)
          ) {
            setNotice("Vyplň platné datum a alespoň jednu nezápornou hodnotu.");
            return;
          }
          const createdId = uid();
          const saved = await write((current) => {
            const existing = current.nutrition.find(
              (row) => row.id === entry.id && row.date === entry.date,
            );
            if (entry.id && !existing) return current;
            const next: NutritionDay = {
              ...existing,
              ...fields,
              id: existing?.id ?? createdId,
              date: entry.date,
              source: entry.source.trim() || undefined,
              note: entry.note,
            };
            return {
              ...current,
              nutrition: existing
                ? current.nutrition.map((row) =>
                    row.id === existing.id ? next : row,
                  )
                : [...current.nutrition, next],
            };
          });
          if (saved) {
            if (!entry.id) setEntry({ ...entry, id: createdId });
            setNotice("Výživa uložena.");
          }
        }}
      >
        <h2>Denní souhrn</h2>
        <div className="form-grid">
          <label>
            Datum
            <AppDateField
              
              required
              value={entry.date}
              onChange={(event) => {
                const day = event.target.value;
                setEntry(
                  form(
                    day,
                    data.nutrition.find((row) => row.date === day),
                  ),
                );
                setNotice("");
              }}
            />
          </label>
          {keys.map((key) => (
            <label key={key}>
              {fields[key]}
              <input
                type="number"
                min="0"
                step="any"
                placeholder="Neuvedeno"
                value={entry.values[key]}
                onChange={(event) =>
                  setEntry({
                    ...entry,
                    values: { ...entry.values, [key]: event.target.value },
                  })
                }
              />
            </label>
          ))}
        </div>
        <label className="stack-label">
          Zdroj hodnot
          <input
            placeholder="Např. vlastní záznam"
            value={entry.source}
            onChange={(event) =>
              setEntry({ ...entry, source: event.target.value })
            }
          />
        </label>
        <label className="stack-label nutrition-note">
          Poznámka
          <textarea
            className="field"
            value={entry.note}
            onChange={(event) =>
              setEntry({ ...entry, note: event.target.value })
            }
          />
        </label>
        {notice && <p role="status">{notice}</p>}
        <button className="primary" type="submit">
          Uložit výživu
        </button>
      </form>
      <article className="panel">
        <h2>Trend výživy</h2>
        <label className="stack-label">
          Metrika výživy
          <AppSelectField
            aria-label="Metrika výživy"
            value={metric}
            onChange={(event) => setMetric(event.target.value as Metric)}
          >
            {Object.entries(metrics).map(([key, label]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </AppSelectField>
        </label>
        <TrendChart
          points={points}
          label={metrics[metric]}
          unit={metric === "balance" || metric.endsWith("Kcal") ? "kcal" : "g"}
        />
        {rows.length > 0 && (
          <button
            className="text-button"
            onClick={() => {
              const header = [
                "datum",
                ...keys,
                "bilanceKcal",
                "zdroj",
                "poznamka",
              ].join(",");
              const content = rows.map((row) =>
                [
                  row.date,
                  ...keys.map((key) => row[key] ?? ""),
                  energyBalance(row) ?? "",
                  safeCsv(row.source ?? ""),
                  safeCsv(row.note),
                ].join(","),
              );
              downloadBackup(
                "\uFEFF" + [header, ...content].join("\r\n"),
                `fitko-vyziva-${date}.csv`,
                "text/csv;charset=utf-8",
              );
            }}
          >
            <Download size={17} /> Exportovat výživu CSV
          </button>
        )}
      </article>
      {rows.map((row) => {
        const balance = energyBalance(row);
        return (
          <article className="history-card" key={row.id}>
            <div>
              <b>{fmt(row.date)}</b>
              <small>
                Příjem{" "}
                {row.intakeKcal === undefined
                  ? "neuveden"
                  : `${fmtNumber(row.intakeKcal)} kcal`}{" "}
                · výdej{" "}
                {row.expenditureKcal === undefined
                  ? "neuveden"
                  : `${fmtNumber(row.expenditureKcal)} kcal`}
              </small>
              <small>
                Bilance{" "}
                {balance === undefined
                  ? "chybí příjem nebo výdej"
                  : `${fmtNumber(balance)} kcal`}
              </small>
              <small>
                B {row.proteinG ?? "—"} g · S {row.carbsG ?? "—"} g · T{" "}
                {row.fatG ?? "—"} g
              </small>
              {row.source && <p>Zdroj {row.source}</p>}
              {row.note && <p>{row.note}</p>}
            </div>
            <button
              className="text-button"
              onClick={() => {
                setEntry(form(row.date, row));
                setNotice("");
                window.scrollTo(0, 0);
              }}
            >
              Upravit den
            </button>
            <button
              className="icon-button"
              aria-label="Smazat výživu za den"
              onClick={async () => {
                if (
                  (await confirmAction("Smazat vybraný záznam výživy?",{accept:"Smazat"})) &&
                  (await write((current) => ({
                    ...current,
                    nutrition: current.nutrition.filter(
                      (record) => record.id !== row.id,
                    ),
                  })))
                ) {
                  if (entry.id === row.id) setEntry(form(row.date));
                }
              }}
            >
              <Trash2 size={17} />
            </button>
          </article>
        );
      })}
    </section>
  );
}
