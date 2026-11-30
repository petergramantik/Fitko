import { useEffect, useState } from "react";
import { ArrowLeft, ArrowRight, Check, Timer } from "lucide-react";
import { ExerciseGuide } from "../../components/ExerciseGuide";
import { catalogId, exerciseGuideId, getExercise } from "../../data/exercises";
import {
  completeSet,
  confirmed,
  describeSet,
  entered,
  lastExerciseSets,
  draftElapsed,
  draftMinutes,
  loadLabels,
} from "../../domain/training";
import { occurrenceId, type Occurrence } from "../../domain/calendar";
import { progression } from "../../engine/progression";
import {
  availableGear,
  compatibleVariants,
  getProfile,
  repetitionLabel,
  requiresEquipmentConfirmation,
} from "../../data/exerciseProfiles";
import { withEquipment } from "../../domain/equipment";
import type {
  BodyArea,
  Draft,
  Equipment,
  Ex,
  LoadUnit,
  Session,
  SetLog,
} from "../../domain/data";

type Props = {
  draft: Draft;
  sessions: Session[];
  equipment: Equipment[];
  restrictedAreas: Set<BodyArea>;
  strengthOptions: Occurrence[];
  onEdit: (update: (draft: Draft) => Draft) => Promise<boolean>;
  onFinish: () => void;
  onCancel: () => void;
};

export function ActiveWorkout({
  draft,
  sessions,
  equipment,
  restrictedAreas,
  strengthOptions,
  onEdit,
  onFinish,
  onCancel,
}: Props) {
  const exercises = draft.workout.exercises;
  const index = Math.min(draft.exerciseIndex ?? 0, exercises.length - 1);
  const exercise = exercises[index];
  const id = catalogId(exercise);
  const guideId = exerciseGuideId(exercise);
  const definition = getExercise(guideId);
  const gear = availableGear(equipment);
  const profile = getProfile(id);
  const affected =
    restrictedAreas.has("other") ||
    (restrictedAreas.size > 0 &&
      (!profile || profile.areas.some((area) => restrictedAreas.has(area)))) ||
    (!!id && requiresEquipmentConfirmation(id, gear));
  const compatible = id ? compatibleVariants(id, gear, restrictedAreas) : [];
  const legacy =
    definition?.alternatives?.filter((key) => {
      const candidate = getProfile(key);
      return (
        !requiresEquipmentConfirmation(key, gear) &&
        (!restrictedAreas.size ||
          (!!candidate &&
            !candidate.areas.some((area) => restrictedAreas.has(area))))
      );
    }) ?? [];
  const alternatives = restrictedAreas.has("other")
    ? []
    : [...new Set([...legacy, ...compatible])].filter((key) => key !== id);
  const sets = draft.logs[exercise.id] ?? [];
  const visibleSets = Math.max(
    sets.length,
    Math.min(draft.setCounts?.[exercise.id] ?? exercise.sets, 30),
  );
  const confirmedCount = sets.filter(confirmed).length;
  const [overview, setOverview] = useState(false);
  const [rest, setRest] = useState(90);
  const [now, setNow] = useState(Date.now);
  const [error, setError] = useState("");
  const seconds = Math.max(0, Math.ceil(((draft.restUntil ?? 0) - now) / 1000));
  useEffect(() => {
    if (
      draft.startedAt === undefined &&
      (!draft.restUntil || draft.restUntil <= Date.now())
    )
      return;
    const update = () => setNow(Date.now());
    const timer = window.setInterval(update, 1000);
    return () => window.clearInterval(timer);
  }, [draft.restUntil, draft.startedAt]);

  const matching = lastExerciseSets(sessions, exercise);
  const prefill = (position: number): SetLog | undefined => {
    const previous = matching?.entries[position] ?? matching?.entries.at(-1);
    if (!previous?.loadUnit) return undefined;
    if (
      definition?.defaultLoad === "landmine-plates" &&
      previous.loadUnit !== definition.defaultLoad
    )
      return undefined;
    const { weight, reps, loadUnit, repetitionUnit } = previous;
    return {
      weight,
      reps,
      loadUnit,
      repetitionUnit,
      weightEntered: true,
      confirmed: false,
    };
  };

  const changeExercise = (next: number) => {
    setError("");
    void onEdit((d) => ({ ...d, exerciseIndex: next }));
  };
  const updateExercise =
    (changes: Partial<Ex>) =>
    (d: Draft): Draft => ({
      ...d,
      workout: {
        ...d.workout,
        exercises: d.workout.exercises.map((ex) =>
          ex.id === exercise.id ? { ...ex, ...changes } : ex,
        ),
      },
    });
  const updateSet = (
    setIndex: number,
    change: Partial<SetLog>,
    startRest = false,
  ) => {
    void onEdit((d) => {
      const current = d.logs[exercise.id] ?? [];
      if (startRest && current[setIndex] && confirmed(current[setIndex]))
        return d;
      const items = Array.from(
        { length: Math.max(current.length, setIndex + 1) },
        (_, pos) => {
          const previous = current[pos] ??
            (pos === setIndex ? prefill(pos) : undefined) ?? {
              reps: 0,
              weight: 0,
              confirmed: false,
            };
          return pos === setIndex ? { ...previous, ...change } : previous;
        },
      );
      const restUntil = startRest ? Date.now() + rest * 1000 : d.restUntil;
      return {
        ...d,
        restUntil,
        logs: { ...d.logs, [exercise.id]: items },
        skipped: d.skipped?.filter((entry) => entry !== exercise.id),
      };
    });
    if (startRest) setNow(Date.now());
  };
  const suggestion =
    !affected &&
    matching &&
    progression(
      withEquipment({ ...exercise, exerciseId: id }, equipment),
      matching.entries,
    );
  const elapsed = draftElapsed(draft, now);

  return (
    <section className="page-section training-active">
      <h1>{draft.workout.name}</h1>
      <div className="workout-actions">
        <button
          className="text-button"
          aria-expanded={overview}
          onClick={() => setOverview(!overview)}
        >
          {overview ? "Zavřít přehled" : "Přehled cviků"}
        </button>
        <button className="text-button" onClick={onCancel}>
          Zrušit trénink
        </button>
      </div>
      {overview && (
        <div className="panel">
          {exercises.map((ex, pos) => (
            <button
              className="choice"
              key={ex.id}
              aria-current={pos === index ? "step" : undefined}
              onClick={() => {
                changeExercise(pos);
                setOverview(false);
              }}
            >
              <span>
                <b>{ex.name}</b>
                <small>
                  {draft.skipped?.includes(ex.id)
                    ? "Přeskočeno"
                    : `${(draft.logs[ex.id] ?? []).filter(confirmed).length} potvrzených sérií`}
                </small>
              </span>
            </button>
          ))}
        </div>
      )}
      <article className="panel">
        <p className="eyebrow">
          Cvik {index + 1} z {exercises.length}
        </p>
        <h2>{exercise.name}</h2>
        <p className="muted">
          Plán {exercise.sets} × {exercise.reps}
        </p>
        {exercise.targetWeight !== undefined && exercise.targetUnit && (
          <p className="guide-focus">
            Cílová zátěž {exercise.targetWeight.toLocaleString("cs-CZ")}{" "}
            {loadLabels[exercise.targetUnit]}
          </p>
        )}
        {exercise.plannedName && (
          <p className="muted">Místo cviku {exercise.plannedName}</p>
        )}
        {affected && (
          <p className="guide-focus" role="status">
            Tento cvik vynech kvůli aktuálnímu omezení nebo chybějícímu
            vybavení. Můžeš vybrat vhodnou variantu nebo přeskočit na další
            cvik.
          </p>
        )}
        {matching && (
          <p className="muted">
            Minule {matching.entries.map(describeSet).join(" · ")}
          </p>
        )}
        {suggestion && (
          <p className="guide-focus">
            Minule byla technika stabilní a všechny série měly alespoň 2
            opakování v rezervě.{" "}
            {suggestion.weight === undefined
              ? "Dostupný přírůstek můžeš doplnit v plánu."
              : `Pokud to dnešní doporučení a stav dovolují, zvaž ${suggestion.weight} ${loadLabels[suggestion.unit]}.`}
          </p>
        )}
        {!!alternatives.length && (
          <label className="stack-label">
            {definition?.technique ? "Alternativa" : "Varianta cviku"}
            <select
              value=""
              disabled={sets.some(entered)}
              onChange={(event) => {
                const variantId = event.target.value;
                const variant = getExercise(variantId);
                if (variant && alternatives.includes(variantId))
                  void onEdit((d) => {
                    if ((d.logs[exercise.id] ?? []).some(entered)) return d;
                    return updateExercise({
                      name: variant.name,
                      exerciseId: variantId,
                      reps:
                        variant.perSide ||
                        variant.repetitionUnit !== definition?.repetitionUnit
                          ? (getProfile(variantId)?.reps ?? exercise.reps)
                          : exercise.reps,
                      plannedName: exercise.plannedName ?? exercise.name,
                      availableLoads: undefined,
                      availableLoadUnit: undefined,
                      targetWeight: undefined,
                      targetUnit: undefined,
                    })(d);
                  });
              }}
            >
              <option value="">
                {sets.some(entered)
                  ? "Variantu určuje rozepsaná série"
                  : "Vybrat variantu"}
              </option>
              {alternatives.map((alt) => (
                <option value={alt} key={alt}>
                  {getExercise(alt)?.name}
                </option>
              ))}
            </select>
          </label>
        )}
        <details className="exercise-guide">
          <summary>
            <span>Technika provedení</span>
          </summary>
          <ExerciseGuide exerciseId={guideId} />
        </details>
        <div className="workout-actions">
          <label className="stack-label">
            Pauza po sérii
            <select
              value={rest}
              onChange={(event) => setRest(Number(event.target.value))}
            >
              {[60, 90, 120, 180].map((duration) => (
                <option key={duration} value={duration}>
                  {duration} s
                </option>
              ))}
            </select>
          </label>
          {seconds > 0 && (
            <p className="rest-display" role="timer">
              <Timer size={18} aria-hidden="true" /> {Math.floor(seconds / 60)}:
              {String(seconds % 60).padStart(2, "0")}
            </p>
          )}
        </div>
        {Array.from({ length: visibleSets }, (_, i) => {
          const savedSet = sets[i];
          const prefilled = !savedSet && prefill(i);
          const set = savedSet ?? (prefilled || undefined);
          const locked = set && confirmed(set);
          const unit =
            set?.loadUnit ??
            (set && entered(set) ? undefined : definition?.defaultLoad);
          const weighed = unit !== "bodyweight" && unit !== "unmeasured";
          return (
            <fieldset className="training-set" key={i}>
              <legend>
                Série {i + 1}
                {locked ? " · potvrzena" : ""}
              </legend>
              {locked ? (
                <div className="workout-actions">
                  <span>{describeSet(set)}</span>
                  <button
                    className="text-button"
                    onClick={() => updateSet(i, { confirmed: false })}
                  >
                    Upravit sérii {i + 1}
                  </button>
                </div>
              ) : (
                <>
                  {prefilled && (
                    <small className="muted">
                      Předvyplněno podle posledního tréninku
                    </small>
                  )}
                  <div className="form-grid">
                    <label>
                      Zátěž
                      <select
                        aria-label={`Zátěž, série ${i + 1}`}
                        value={unit ?? ""}
                        onChange={(event) => {
                          const loadUnit = event.target.value as LoadUnit;
                          updateSet(i, {
                            loadUnit,
                            confirmed: false,
                            weight: 0,
                            weightEntered: false,
                          });
                        }}
                      >
                        <option value="" disabled>
                          Vyber jednotku
                        </option>
                        {Object.entries(loadLabels)
                          .filter(
                            ([key]) =>
                              (key === "landmine-plates") ===
                                (definition?.defaultLoad ===
                                  "landmine-plates") || key === set?.loadUnit,
                          )
                          .map(([value, label]) => (
                            <option key={value} value={value}>
                              {label}
                            </option>
                          ))}
                      </select>
                    </label>
                    {weighed && (
                      <label>
                        Váha
                        <input
                          type="number"
                          min="0"
                          step="any"
                          inputMode="decimal"
                          aria-label={`Váha, série ${i + 1}`}
                          value={
                            set?.weightEntered || set?.weight ? set.weight : ""
                          }
                          onChange={(event) => {
                            const value = event.target.value;
                            updateSet(i, {
                              weight: Number(value),
                              weightEntered: value !== "",
                              loadUnit: unit,
                              confirmed: false,
                            });
                          }}
                        />
                      </label>
                    )}
                    <label>
                      {repetitionLabel(
                        definition?.repetitionUnit,
                        definition?.perSide,
                      )}
                      <input
                        type="number"
                        min="1"
                        step="1"
                        inputMode="numeric"
                        aria-label={`${repetitionLabel(definition?.repetitionUnit)}, série ${i + 1}`}
                        value={set?.reps || ""}
                        onChange={(event) =>
                          updateSet(i, {
                            reps: Number(event.target.value),
                            repetitionUnit: definition?.repetitionUnit,
                            loadUnit: unit,
                            confirmed: false,
                          })
                        }
                      />
                    </label>
                    <label>
                      Rezerva (RIR)
                      <input
                        type="number"
                        min="0"
                        max="10"
                        step="1"
                        inputMode="numeric"
                        aria-label={`RIR, série ${i + 1}`}
                        value={set?.rir ?? ""}
                        onChange={(event) => {
                          const value = event.target.value;
                          if (
                            value !== "" &&
                            (!Number.isInteger(Number(value)) ||
                              Number(value) < 0 ||
                              Number(value) > 10)
                          )
                            return;
                          updateSet(i, {
                            rir: value === "" ? undefined : Number(value),
                            loadUnit: unit,
                            confirmed: false,
                          });
                        }}
                      />
                    </label>
                    <label>
                      Technika
                      <select
                        aria-label={`Technika, série ${i + 1}`}
                        value={
                          set?.techniqueStable === undefined
                            ? ""
                            : String(set.techniqueStable)
                        }
                        onChange={(event) => {
                          const value = event.target.value;
                          updateSet(i, {
                            techniqueStable:
                              value === "" ? undefined : value === "true",
                            loadUnit: unit,
                            confirmed: false,
                          });
                        }}
                      >
                        <option value="">Neuvedena</option>
                        <option value="true">Stabilní</option>
                        <option value="false">Nejistá</option>
                      </select>
                    </label>
                  </div>
                  <button
                    className="text-button"
                    onClick={() => {
                      if (
                        !set ||
                        !completeSet(set) ||
                        !unit ||
                        (weighed && !set.weightEntered && !set.weight)
                      ) {
                        setError(
                          `Série ${i + 1} potřebuje kladnou celou hodnotu, jednotku zátěže a případně váhu.`,
                        );
                        return;
                      }
                      setError("");
                      updateSet(
                        i,
                        {
                          confirmed: true,
                          loadUnit: unit,
                          repetitionUnit: definition?.repetitionUnit,
                        },
                        true,
                      );
                    }}
                  >
                    <Check size={16} /> Potvrdit sérii {i + 1}
                  </button>
                </>
              )}
            </fieldset>
          );
        })}
        {error && <p role="alert">{error}</p>}
        <div className="workout-actions">
          <button
            className="text-button"
            disabled={visibleSets >= 30}
            onClick={() =>
              void onEdit((d) => ({
                ...d,
                setCounts: { ...d.setCounts, [exercise.id]: visibleSets + 1 },
              }))
            }
          >
            Přidat sérii
          </button>
          <button
            className="text-button"
            disabled={
              visibleSets <= 1 ||
              Boolean(
                sets.at(visibleSets - 1) && entered(sets[visibleSets - 1]),
              )
            }
            onClick={() => {
              void onEdit((d) => {
                const current = d.logs[exercise.id] ?? [];
                if (
                  current[visibleSets - 1] &&
                  entered(current[visibleSets - 1])
                )
                  return d;
                return {
                  ...d,
                  setCounts: { ...d.setCounts, [exercise.id]: visibleSets - 1 },
                  logs: {
                    ...d.logs,
                    [exercise.id]: current.slice(0, visibleSets - 1),
                  },
                };
              });
            }}
          >
            Odebrat prázdnou sérii
          </button>
        </div>
        <div className="workout-actions">
          <button
            className="text-button"
            disabled={index === 0}
            onClick={() => changeExercise(index - 1)}
          >
            <ArrowLeft size={16} /> Předchozí
          </button>
          <button
            className="text-button"
            disabled={index + 1 === exercises.length}
            onClick={() => changeExercise(index + 1)}
          >
            Další cvik <ArrowRight size={16} />
          </button>
          {!confirmedCount && (
            <button
              className="text-button"
              onClick={() => {
                if (
                  sets.some(entered) &&
                  !window.confirm("Přeskočit cvik s rozepsanými sériemi?")
                )
                  return;
                void onEdit((d) => ({
                  ...d,
                  skipped: [...new Set([...(d.skipped ?? []), exercise.id])],
                  exerciseIndex: Math.min(index + 1, exercises.length - 1),
                }));
              }}
            >
              Přeskočit cvik
            </button>
          )}
        </div>
      </article>
      <details className="exercise-guide panel">
        <summary>
          <span>Celý trénink a kalendář</span>
        </summary>
        {elapsed !== undefined && (
          <div className="workout-actions">
            <span>
              Čas tréninku {Math.floor(elapsed / 60000)}:
              {String(Math.floor(elapsed / 1000) % 60).padStart(2, "0")}
            </span>
            <button
              className="text-button"
              type="button"
              onClick={() => {
                const stamp = Date.now();
                setNow(stamp);
                void onEdit((d) =>
                  d.startedAt === undefined
                    ? { ...d, startedAt: stamp }
                    : {
                        ...d,
                        startedAt: undefined,
                        elapsedMs: draftElapsed(d, stamp),
                      },
                );
              }}
            >
              {draft.startedAt === undefined ? "Spustit čas" : "Pozastavit čas"}
            </button>
          </div>
        )}
        <div className="form-grid">
          <label>
            Skutečné minuty
            <input
              type="number"
              min="0.1"
              step="any"
              placeholder={String(draftMinutes(draft, now) ?? "")}
              value={draft.durationMin ?? ""}
              onChange={(event) => {
                const value = event.target.value;
                if (value === "" || Number(value) > 0)
                  void onEdit((d) => ({
                    ...d,
                    durationMin: value === "" ? undefined : Number(value),
                  }));
              }}
            />
          </label>
          <label>
            Náročnost (RPE 0–10)
            <input
              type="number"
              min="0"
              max="10"
              step="1"
              value={draft.rpe ?? ""}
              onChange={(event) => {
                const value = event.target.value;
                if (
                  value === "" ||
                  (Number.isInteger(Number(value)) &&
                    Number(value) >= 0 &&
                    Number(value) <= 10)
                ) {
                  void onEdit((d) => ({
                    ...d,
                    rpe: value === "" ? undefined : Number(value),
                  }));
                }
              }}
            />
          </label>
        </div>
        {(strengthOptions.length > 0 || draft.calendarOccurrence) && (
          <label className="stack-label">
            Propojit s aktivitou v kalendáři
            <select
              value={
                draft.calendarOccurrence
                  ? occurrenceId(
                      draft.calendarOccurrence.eventId,
                      draft.calendarOccurrence.originalDate,
                    )
                  : ""
              }
              onChange={(event) => {
                const choice = strengthOptions.find(
                  (entry) => entry.id === event.target.value,
                );
                const ref = choice?.event
                  ? {
                      eventId: choice.event.id,
                      originalDate: choice.originalDate,
                    }
                  : undefined;
                void onEdit((d) => ({ ...d, calendarOccurrence: ref }));
              }}
            >
              <option value="">Samostatný silový trénink</option>
              {draft.calendarOccurrence &&
                !strengthOptions.some(
                  (entry) =>
                    entry.id ===
                    occurrenceId(
                      draft.calendarOccurrence!.eventId,
                      draft.calendarOccurrence!.originalDate,
                    ),
                ) && (
                  <option
                    value={occurrenceId(
                      draft.calendarOccurrence.eventId,
                      draft.calendarOccurrence.originalDate,
                    )}
                  >
                    Aktivita už není dostupná
                  </option>
                )}
              {strengthOptions.map((entry) => (
                <option key={entry.id} value={entry.id}>
                  {entry.title}
                </option>
              ))}
            </select>
          </label>
        )}
      </details>
      <label className="stack-label session-note">
        Poznámka k tréninku
        <textarea
          className="field"
          value={draft.note}
          onChange={(event) => {
            const note = event.target.value;
            void onEdit((d) => ({ ...d, note }));
          }}
        />
      </label>
      <button className="primary" onClick={onFinish}>
        Uložit trénink
      </button>
    </section>
  );
}
