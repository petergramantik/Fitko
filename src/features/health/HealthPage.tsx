import {AppSelectField,AppDateField} from "../../components/AppDialog";
import { useState } from "react";
import { validDate } from "../../dataValidation.js";
import type { BodyArea, Data, HealthStatus } from "../../domain/data";
import { fmt, uid } from "../../domain/date";
import type { useLocalData } from "../../storage/useLocalData";

export function HealthPage({
  storage,
  date,
  setToast,
}: {
  storage: ReturnType<typeof useLocalData>;
  date: string;
  setToast: (message: string) => void;
}) {
  const { data } = storage;
  const setData = (update: (data: Data) => Data) => {
    void storage.write(update);
  };
  const [hs, setHs] = useState({
    kind: "illness" as HealthStatus["kind"],
    startDate: date,
    title: "",
    area: "" as BodyArea | "",
    details: "",
  });
  return (
    <section className="page-section">
      <h1>Omezení a nemoc</h1>
      <div className="panel">
        <h2>Zaznamenat stav</h2>
        <div className="form-grid">
          <label>
            Typ
            <AppSelectField
              value={hs.kind}
              onChange={(e) =>
                setHs((v) => ({
                  ...v,
                  kind: e.target.value as HealthStatus["kind"],
                }))
              }
            >
              <option value="illness">Nemoc</option>
              <option value="injury">Zranění</option>
              <option value="limitation">Omezení</option>
            </AppSelectField>
          </label>
          <label>
            Od data
            <AppDateField
              
              value={hs.startDate}
              onChange={(e) =>
                setHs((v) => ({ ...v, startDate: e.target.value }))
              }
            />
          </label>
        </div>
        {hs.kind !== "illness" && (
          <label className="stack-label">
            Oblast omezení
            <AppSelectField
              value={hs.area}
              onChange={(event) =>
                setHs((state) => ({
                  ...state,
                  area: event.target.value as BodyArea | "",
                }))
              }
            >
              <option value="">Celkové nebo neurčené</option>
              <option value="shoulder">Rameno a horní končetina</option>
              <option value="back">Záda</option>
              <option value="lower">Nohy a kyčle</option>
              <option value="other">Jiné</option>
            </AppSelectField>
          </label>
        )}
        <input
          className="field"
          aria-label="Název / popis"
          placeholder="Název / popis"
          value={hs.title}
          onChange={(e) => setHs((v) => ({ ...v, title: e.target.value }))}
        />
        <textarea
          className="field"
          aria-label="Příznaky, omezení, poznámky (bez diagnóz)"
          placeholder="Příznaky, omezení, poznámky (bez diagnóz)"
          value={hs.details}
          onChange={(e) => setHs((v) => ({ ...v, details: e.target.value }))}
        />
        <button
          className="primary"
          onClick={async () => {
            if (!hs.title.trim() || !validDate(hs.startDate)) {
              setToast("Vyplň název a platné datum začátku.");
              return;
            }
            const saved = await storage.write((d) => ({
              ...d,
              health: [
                ...d.health,
                {
                  ...hs,
                  area:
                    hs.kind === "illness" ? undefined : hs.area || undefined,
                  id: uid(),
                  active: true,
                },
              ],
            }));
            setHs((v) => ({ ...v, title: "", details: "" }));
            if (!saved) return;
            setToast("Zdravotní záznam přidán.");
          }}
        >
          Uložit stav
        </button>
      </div>
      {data.health.map((x) => (
        <article className="history-card" key={x.id}>
          <div>
            <b>{x.title}</b>
            <small>
              {x.kind === "illness"
                ? "Nemoc"
                : x.kind === "injury"
                  ? "Zranění"
                  : "Omezení"}{" "}
              · od {fmt(x.startDate)} · {x.active ? "aktivní" : "uzavřeno"}
            </small>
            <p>{x.details}</p>
          </div>
          <button
            className="icon-button"
            onClick={() => {
              if (x.active && x.startDate > date) {
                setToast(
                  "Záznam s budoucím datem začátku zatím nelze uzavřít.",
                );
                return;
              }
              setData((d) => ({
                ...d,
                health: d.health.map((y) =>
                  y.id === x.id
                    ? {
                        ...y,
                        active: !y.active,
                        endDate: !y.active ? undefined : date,
                      }
                    : y,
                ),
              }));
            }}
          >
            {x.active ? "Uzavřít" : "Obnovit"}
          </button>
        </article>
      ))}
      <p className="muted">
        Záznam pomáhá plánování, není zdravotní diagnózou ani potvrzením
        způsobilosti k potápění.
      </p>
    </section>
  );
}
