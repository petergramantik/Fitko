import {useBackStep} from "../../domain/useBackStep";
import {useState} from "react";
import {useLocalPlans} from "../../domain/useLocalPlans";
import {portableKind,projectWithPortable} from "../../domain/fitkoActivity";
import {usePortableActivity} from "../../domain/usePortableActivity";
import type {Manifest} from "../../domain/fitkoV2";
import { CalendarDays, Plus } from "lucide-react";
import { validDate } from "../../dataValidation.js";
import { addDays, fmt, uid } from "../../domain/date";
import {
  activityKinds,
  activityLabel,
  intensities,
  occurrenceStatuses,
  seasonallyPaused,
  sessionLoad,
  type Occurrence,
} from "../../domain/calendar";
import type {
  CalendarEvent,
  Data,
  OccurrenceOverride,
  OccurrenceStatus,
} from "../../domain/data";

type Props = {
  data: Data;
  date: string;
  write: (update: (data: Data) => Data) => Promise<boolean>;
  start: (planId: string, entry: Occurrence) => void;
  startPortable?:(entry:Occurrence)=>void;
  initialOccurrence?:Occurrence;
  onBack?:()=>void;
};
type SeriesForm = {
  original?: CalendarEvent;
  title: string;
  date: string;
  time: string;
  workoutId: string;
  portablePlan?:CalendarEvent["portablePlan"];
  skipMatchDays: boolean;
  durationMin: string;
  kind: CalendarEvent["kind"];
  recurrence: CalendarEvent["recurrence"];
  intensity: CalendarEvent["intensity"];
  endDate: string;
  seasonal: boolean;
  note: string;
};
type OccurrenceForm = {
  original: Occurrence;
  date: string;
  time: string;
  title: string;
  status: OccurrenceStatus;
  durationMin: string;
  intensity: CalendarEvent["intensity"];
  actualDurationMin: string;
  actualRpe: string;
  actualIntensity: CalendarEvent["intensity"] | "";
};
function occurrenceForm(entry:Occurrence, complete=false):OccurrenceForm { return {original:entry,date:entry.date,time:entry.time??"",title:entry.title,status:complete?"completed":entry.status,durationMin:String(entry.plannedDurationMin??""),intensity:entry.plannedIntensity??"moderate",actualDurationMin:String(entry.actualDurationMin??""),actualRpe:String(entry.actualRpe??""),actualIntensity:entry.actualIntensity??""}; }
const optionalNumber = (value: string) =>
  value === "" ? undefined : Number(value);
const duration = (value: number | undefined) =>
  value === undefined || (Number.isFinite(value) && value > 0);
const rpe = (value: number | undefined) =>
  value === undefined || (Number.isInteger(value) && value >= 0 && value <= 10);
const recurrenceLabels = {
  none: "Jednorázově",
  weekly: "Každý týden",
  biweekly: "Každé 2 týdny",
};

export function CalendarPage({
  data,
  date,
  write,
  start: startWorkout, startPortable, initialOccurrence, onBack,
}: Props) {
  const portable=usePortableActivity();const {plans:packages,error:packageError}=useLocalPlans();
  const [range, setRange] = useState<string>();
  const [series, setSeries] = useState<SeriesForm>();
  const [single, setSingle] = useState<OccurrenceForm|undefined>(()=>initialOccurrence?occurrenceForm(initialOccurrence,true):undefined);
  const [error, setError] = useState("");
  useBackStep(!!series||!!single&&!initialOccurrence,()=>{if(confirm("Zahodit neuložené změny aktivity?")){if(series)setSeries(undefined);else setSingle(undefined);}});
  const start = range && range>date ? range : date;
  const end = addDays(start, 83);
  const entries = projectWithPortable(data,portable.occurrences,start,end).filter(e=>e.status==="planned"||e.status==="confirmed");
  const openSeries = (event?: CalendarEvent) => {
    setError("");
    setSeries(
      event
        ? {
            original: event,
            title: event.title,
            date: event.date,
            time: event.time ?? "",
            workoutId: event.workoutId ?? "",portablePlan:event.portablePlan,
            skipMatchDays: event.skipMatchDays ?? false,
            kind: event.kind,
            durationMin: String(event.durationMin),
            intensity: event.intensity,
            recurrence: event.recurrence,
            endDate: event.endDate ?? "",
            seasonal: event.seasonal ?? seasonallyPaused(event, "2026-01-01"),
            note: event.note,
          }
        : {
            title: "",
            date,
            time: "",
            workoutId: "",
            skipMatchDays: false,
            kind: "table-tennis",
            durationMin: "60",
            intensity: "moderate",
            recurrence: "none",
            endDate: "",
            seasonal: false,
            note: "",
          },
    );
  };

  if (series) {
    return (
      <section className="page-section">
        <h1>{series.original ? "Upravit plán aktivity" : "Nová aktivita"}</h1>
        <form
          className="panel"
          onSubmit={async (event) => {
            event.preventDefault();
            const minutes = Number(series.durationMin);
            if (
              !series.title.trim() ||
              !validDate(series.date) ||
              minutes <= 0 ||
              !duration(minutes) ||
              (series.endDate && !validDate(series.endDate))
            ) {
              setError("Vyplň název, datum a kladnou plánovanou délku.");
              return;
            }
            const { original } = series;
            const saved = await write((current) => {
              const previous =
                original &&
                current.events.find((entry) => entry.id === original.id);
              if (
                original &&
                JSON.stringify(previous) !== JSON.stringify(original)
              )
                return current;
              const updated: CalendarEvent = {
                ...previous,
                id: original?.id ?? uid(),
                title: series.title.trim(),
                date: series.date,
                time: series.time || undefined,
                workoutId:
                  series.kind === "strength" && !series.portablePlan
                    ? series.workoutId || undefined
                    : undefined,
                portablePlan:series.portablePlan,
                skipMatchDays:
                  series.kind === "football" && series.skipMatchDays
                    ? true
                    : undefined,
                kind: series.kind,
                durationMin: minutes,
                intensity: series.intensity,
                recurrence: series.recurrence,
                note: series.note,
                seasonal: series.seasonal,
                endDate:
                  series.recurrence === "none"
                    ? undefined
                    : series.endDate || undefined,
              };
              if (previous) {
                const overrides = { ...previous.overrides };
                const doneDates = new Set([
                  ...(previous.actualDates ?? []),
                  ...Object.entries(overrides)
                    .filter(([, value]) => value.status === "completed")
                    .map(([key]) => key),
                  ...current.sessions
                    .filter(
                      (session) =>
                        session.calendarOccurrence?.eventId === previous.id,
                    )
                    .map((session) => session.calendarOccurrence!.originalDate),
                ]);
                for (const originalDate of doneDates) {
                  const was = overrides[originalDate];
                  overrides[originalDate] = {
                    title: previous.title,
                    durationMin: previous.durationMin,
                    time: previous.time,
                    intensity: previous.intensity,
                    ...was,
                    status: was?.status ?? "completed",
                  };
                }
                updated.overrides = overrides;
                return {
                  ...current,
                  events: current.events.map((entry) =>
                    entry.id === previous.id ? updated : entry,
                  ),
                };
              }
              return { ...current, events: [...current.events, updated] };
            });
            if (saved) setSeries(undefined);
            else
              setError("Plán se nepodařilo uložit. Zkontroluj aktuální data.");
          }}
        >
          <div className="form-grid">
            <label>
              Čas začátku{" "}
              <input
                type="time"
                value={series.time}
                onChange={(event) =>
                  setSeries({ ...series, time: event.target.value })
                }
              />
            </label>
            {data.planFormat!==2&&series.kind === "strength" && !series.portablePlan && (
              <label>
                Silová sestava{" "}
                <select
                  value={series.workoutId}
                  onChange={(event) =>
                    setSeries({ ...series, workoutId: event.target.value })
                  }
                >
                  <option value="">Neurčena</option>
                  {data.workouts
                    .filter(
                      (workout) =>
                        !workout.archived || workout.id === series.workoutId,
                    )
                    .map((workout) => (
                      <option key={workout.id} value={workout.id}>
                        {workout.name}
                        {workout.archived && " · v archivu"}
                      </option>
                    ))}
                </select>
              </label>
            )}
          </div>
          {packageError&&<p role="status">Přenosné plány nelze načíst.</p>}
          <label className="stack-label">Přenosný trénink FITKO 2.0<select aria-label="Přenosný trénink FITKO 2.0" value={series.portablePlan?JSON.stringify([series.portablePlan.packageId,series.portablePlan.variantId]):""} onChange={e=>{if(!e.target.value){setSeries({...series,portablePlan:undefined});return;}const [packageId,variantId]=JSON.parse(e.target.value);const p=packages.find(x=>x.id===packageId),v=p?.manifest.plan.variants.find((x:Manifest)=>x.id===variantId);if(!p||!v)return;const kind=portableKind(p.manifest);setSeries({...series,portablePlan:{packageId,variantId},workoutId:"",kind:series.original?series.kind:kind==="hiit"||kind==="mobility"?"other":kind,title:series.title||p.manifest.plan.name+" · "+v.name,durationMin:v.estimatedDurationSec?String(Math.ceil(v.estimatedDurationSec/60)):series.durationMin});}}><option value="">Bez přenosného plánu</option>{series.portablePlan&&!packages.some(p=>p.id===series.portablePlan?.packageId&&p.manifest.plan.variants.some((v:Manifest)=>v.id===series.portablePlan?.variantId))&&<option value={JSON.stringify([series.portablePlan.packageId,series.portablePlan.variantId])}>Původní varianta nedostupná</option>}{packages.filter(p=>!p.archived||p.id===series.portablePlan?.packageId).flatMap(p=>p.manifest.plan.variants.map((v:Manifest)=><option key={p.id+":"+v.id} value={JSON.stringify([p.id,v.id])}>{p.manifest.plan.name} · {v.name}{p.archived?" · v archivu":""}</option>))}</select></label>
          {series.kind === "football" && (
            <label className="check-label">
              <input
                type="checkbox"
                checked={series.skipMatchDays}
                onChange={(event) =>
                  setSeries({ ...series, skipMatchDays: event.target.checked })
                }
              />
              Vynechat ve dnech zápasů
            </label>
          )}
          <label className="stack-label">
            Název
            <input
              required
              value={series.title}
              onChange={(event) =>
                setSeries({ ...series, title: event.target.value })
              }
            />
          </label>
          <div className="form-grid">
            <label>
              Typ
              <select
                aria-label="Typ"
                value={series.kind}
                disabled={Boolean(series.original)}
                onChange={(event) =>
                  setSeries({
                    ...series,
                    kind: event.target.value as CalendarEvent["kind"],
                  })
                }
              >
                {Object.entries(activityKinds).map(([kind, label]) => (
                  <option key={kind} value={kind}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
            <label>
              První datum
              <input
                type="date"
                required
                value={series.date}
                onChange={(event) =>
                  setSeries({ ...series, date: event.target.value })
                }
              />
            </label>
            <label>
              Plánované minuty
              <input
                type="number"
                min="0.1"
                step="any"
                required
                value={series.durationMin}
                onChange={(event) =>
                  setSeries({ ...series, durationMin: event.target.value })
                }
              />
            </label>
            <label>
              Plánovaná intenzita
              <select
                value={series.intensity}
                onChange={(event) =>
                  setSeries({
                    ...series,
                    intensity: event.target.value as CalendarEvent["intensity"],
                  })
                }
              >
                {Object.entries(intensities).map(([key, label]) => (
                  <option key={key} value={key}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Opakování
              <select aria-label="Opakování"
                value={series.recurrence}
                onChange={(event) =>
                  setSeries({
                    ...series,
                    recurrence: event.target
                      .value as CalendarEvent["recurrence"],
                  })
                }
              >
                {Object.entries(recurrenceLabels).map(([key, label]) => (
                  <option key={key} value={key}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
            {series.recurrence !== "none" && (
              <label>
                Poslední datum série
                <input
                  type="date"
                  value={series.endDate}
                  onChange={(event) =>
                    setSeries({ ...series, endDate: event.target.value })
                  }
                />
              </label>
            )}
          </div>
          <label className="check-label">
            <input
              type="checkbox"
              checked={series.seasonal}
              onChange={(event) =>
                setSeries({ ...series, seasonal: event.target.checked })
              }
            />{" "}
            Vynechat prosinec až únor
          </label>
          <label className="stack-label">
            Poznámka
            <textarea
              className="field"
              value={series.note}
              onChange={(event) =>
                setSeries({ ...series, note: event.target.value })
              }
            />
          </label>
          {error && <p role="alert">{error}</p>}
          <button className="primary" type="submit">
            Uložit plán aktivity
          </button>
          <button
            className="secondary"
            type="button"
            onClick={() => setSeries(undefined)}
          >
            Zpět do kalendáře
          </button>
        </form>
      </section>
    );
  }

  if (single) {
    return (
      <section className="page-section">
        <h1>Upravit výskyt</h1>
        <form
          className="panel"
          onSubmit={async (event) => {
            event.preventDefault();
            const actualDurationMin = optionalNumber(single.actualDurationMin);
            const actualRpe = optionalNumber(single.actualRpe);
            const plannedDuration = optionalNumber(single.durationMin);
            if (
              !single.title.trim() ||
              !validDate(single.date) ||
              !duration(plannedDuration) ||
              (single.status === "completed" &&
                (single.date > date ||
                  !duration(actualDurationMin) ||
                  !rpe(actualRpe)))
            ) {
              setError(
                "Zkontroluj datum, kladné minuty a RPE od 0 do 10. Aktivity v budoucnu nelze označit za absolvované.",
              );
              return;
            }
            const source = single.original.event;
            if (!source) return;
            const saved = await write((current) => {
              const latest = current.events.find(
                (entry) => entry.id === source.id,
              );
              if (JSON.stringify(latest) !== JSON.stringify(source))
                return current;
              const override: OccurrenceOverride = {
                title: single.title.trim(),
                date: single.date,
                time: single.time || undefined,
                status: single.status,
                durationMin: plannedDuration,
                intensity: single.intensity,
                ...(single.status === "completed" && {
                  actualDurationMin,
                  actualRpe,
                  actualIntensity: single.actualIntensity || undefined,
                }),
              };
              return {
                ...current,
                events: current.events.map((entry) =>
                  entry.id === source.id
                    ? {
                        ...entry,
                        overrides: {
                          ...entry.overrides,
                          [single.original.originalDate]: override,
                        },
                      }
                    : entry,
                ),
              };
            });
            if (saved) {setSingle(undefined);onBack?.();}
            else
              setError(
                "Výskyt se nepodařilo uložit. Zkontroluj aktuální data.",
              );
          }}
        >
          <label className="stack-label">
            Čas začátku
            <input
              type="time"
              value={single.time}
              onChange={(event) =>
                setSingle({ ...single, time: event.target.value })
              }
            />
          </label>
          <label className="stack-label">
            Název výskytu
            <input
              required
              value={single.title}
              onChange={(event) =>
                setSingle({ ...single, title: event.target.value })
              }
            />
          </label>
          <div className="form-grid">
            <label>
              Datum výskytu
              <input
                required
                type="date"
                value={single.date}
                onChange={(event) =>
                  setSingle({ ...single, date: event.target.value })
                }
              />
            </label>
            <label>
              Stav
              <select
                value={single.status}
                onChange={(event) =>
                  setSingle({
                    ...single,
                    status: event.target.value as OccurrenceStatus,
                  })
                }
              >
                {Object.entries(occurrenceStatuses).map(([key, label]) => (
                  <option key={key} value={key}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Plánované minuty
              <input
                type="number"
                min="0.1"
                step="any"
                value={single.durationMin}
                onChange={(event) =>
                  setSingle({ ...single, durationMin: event.target.value })
                }
              />
            </label>
            <label>
              Plánovaná intenzita
              <select
                value={single.intensity}
                onChange={(event) =>
                  setSingle({
                    ...single,
                    intensity: event.target.value as CalendarEvent["intensity"],
                  })
                }
              >
                {Object.entries(intensities).map(([key, label]) => (
                  <option key={key} value={key}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
            {single.status === "completed" && (
              <>
                <label>
                  Skutečné minuty
                  <input
                    type="number"
                    min="0.1"
                    step="any"
                    value={single.actualDurationMin}
                    onChange={(event) =>
                      setSingle({
                        ...single,
                        actualDurationMin: event.target.value,
                      })
                    }
                  />
                </label>
                <label>
                  Skutečná náročnost (RPE 0–10)
                  <input
                    type="number"
                    min="0"
                    max="10"
                    step="1"
                    value={single.actualRpe}
                    onChange={(event) =>
                      setSingle({ ...single, actualRpe: event.target.value })
                    }
                  />
                </label>
                <label>
                  Skutečná intenzita
                  <select
                    value={single.actualIntensity}
                    onChange={(event) =>
                      setSingle({
                        ...single,
                        actualIntensity: event.target
                          .value as OccurrenceForm["actualIntensity"],
                      })
                    }
                  >
                    <option value="">Neuvedena</option>
                    {Object.entries(intensities).map(([key, label]) => (
                      <option key={key} value={key}>
                        {label}
                      </option>
                    ))}
                  </select>
                </label>
              </>
            )}
          </div>
          {error && <p role="alert">{error}</p>}
          <button type="submit" className="primary">
            Uložit výskyt
          </button>
          <button
            type="button"
            className="secondary"
            onClick={() => {setSingle(undefined);onBack?.();}}
          >
            Zpět
          </button>
        </form>
      </section>
    );
  }

  return (
    <section className="page-section">
      <h1>Kalendář</h1>
      <div className="panel">
        <button className="primary" onClick={() => openSeries()}>
          <Plus size={17} /> Nová aktivita
        </button>
        <div className="form-grid">
          <label>
            Zobrazit od
            <input
              type="date"
              value={start}
              onChange={(event) => {
                if (validDate(event.target.value)) setRange(event.target.value);
              }}
            />
          </label>
          <button className="text-button" onClick={() => setRange(undefined)}>
            <CalendarDays size={17} /> Od dneška
          </button>
        </div>
        <p className="muted">Do {fmt(end)}</p>
      </div>
      {entries.length === 0 && (
        <p className="muted">V tomto období nejsou záznamy.</p>
      )}
      {entries.map((entry) => {
        const load = sessionLoad(entry);
        const workout = data.workouts.find(
          (plan) => plan.id === entry.event?.workoutId,
        );
        return (
          <article className="history-card" key={entry.id}>
            <div>
              <b>{entry.title}</b>
              <small>
                {fmt(entry.date)}
                {entry.time && " · " + entry.time} · {activityLabel(entry.kind)}{" "}
                · {occurrenceStatuses[entry.status]}
              </small>
              {entry.date !== entry.originalDate && (
                <small>Přesunuto z {fmt(entry.originalDate)}</small>
              )}
              {entry.plannedDurationMin !== undefined && (
                <small>
                  Plán {entry.plannedDurationMin} min ·{" "}
                  {entry.plannedIntensity &&
                    intensities[entry.plannedIntensity]}{" "}
                  intenzita
                </small>
              )}
              {entry.status === "completed" && (
                <small>
                  Skutečnost{" "}
                  {entry.actualDurationMin !== undefined
                    ? `${entry.actualDurationMin} min`
                    : "délka neuvedena"}
                  {entry.actualRpe !== undefined && ` · RPE ${entry.actualRpe}`}
                  {entry.actualIntensity &&
                    ` · ${intensities[entry.actualIntensity]} intenzita`}
                  {load !== undefined &&
                    ` · zátěž ${Math.round(load * 10) / 10} j.`}
                </small>
              )}
              {entry.event?.note && <p>{entry.event.note}</p>}
              {entry.session && <small>Záznam z tréninkového deníku</small>}
              {workout?.archived &&
                (entry.status === "planned" ||
                  entry.status === "confirmed") && (
                  <small>Silová sestava je v archivu</small>
                )}
            </div>
            {entry.event && (
              <div className="calendar-actions">
                {entry.event.portablePlan&&entry.date===date&&startPortable&&packages.some(p=>p.id===entry.event?.portablePlan?.packageId&&!p.archived&&p.manifest.plan.variants.some((v:Manifest)=>v.id===entry.event?.portablePlan?.variantId))&&<button className="text-button" onClick={()=>startPortable(entry)}>Zahájit přenosný trénink</button>}
                {data.planFormat!==2&&entry.kind === "strength" && !entry.event.portablePlan &&
                  entry.date === date &&
                  (entry.status === "planned" ||
                    entry.status === "confirmed") &&
                  workout &&
                  !workout.archived &&
                  workout.exercises.length > 0 && (
                    <button
                      className="text-button"
                      onClick={() => startWorkout(workout.id, entry)}
                    >
                      Zahájit trénink
                    </button>
                  )}
                {!entry.session && (
                  <button
                    className="text-button"
                    onClick={() => {
                      setError("");
                      setSingle({
                        original: entry,
                        date: entry.date,
                        time: entry.time ?? "",
                        title: entry.title,
                        status: entry.status,
                        durationMin: String(entry.plannedDurationMin ?? ""),
                        intensity: entry.plannedIntensity ?? "moderate",
                        actualDurationMin: String(
                          entry.actualDurationMin ?? "",
                        ),
                        actualRpe: String(entry.actualRpe ?? ""),
                        actualIntensity: entry.actualIntensity ?? "",
                      });
                    }}
                  >
                    Upravit výskyt
                  </button>
                )}
                <button
                  className="text-button"
                  onClick={() => openSeries(entry.event)}
                >
                  {entry.event.recurrence === "none"
                    ? "Upravit plán"
                    : "Upravit sérii"}
                </button>
              </div>
            )}
          </article>
        );
      })}
      {data.events.length > 0 && (
        <details className="panel workout-plans">
          <summary>Spravovat všechny plány aktivit</summary>
          {data.events.map((event) => (
            <button
              key={event.id}
              className="choice"
              onClick={() => openSeries(event)}
            >
              <span>
                <b>{event.title}</b>
                <small>
                  {fmt(event.date)} · {recurrenceLabels[event.recurrence]}
                </small>
              </span>
            </button>
          ))}
        </details>
      )}
    </section>
  );
}
