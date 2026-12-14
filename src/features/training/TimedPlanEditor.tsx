import { useState } from "react";
import { replaceTimedExercise } from "./planAlternatives";
import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";
import { exerciseDatabase } from "../../data/exercises";
import { mobilityAreas, timedStepExerciseId } from "../../data/timedRoutines";
import type { TimedPlan, TimedStep } from "../../domain/data";

const phases: Record<
  TimedStep["phase"],
  { title: string; seconds: number; instruction: string }
> = {
  warmup: {
    title: "Rozcvičení",
    seconds: 300,
    instruction: "Postupně zvyšuj tempo a zkus lehká opakování.",
  },
  work: { title: "Cvik", seconds: 20, instruction: "" },
  rest: {
    title: "Pauza",
    seconds: 30,
    instruction: "Vydýchej se a připrav další cvik.",
  },
  cooldown: {
    title: "Zklidnění",
    seconds: 180,
    instruction: "Postupně zpomal a klidně dýchej.",
  },
};
const guidedExercises = Object.entries(exerciseDatabase)
  .filter(([, exercise]) => exercise.technique)
  .sort(([, a], [, b]) => a.name.localeCompare(b.name, "cs"));
type Props = {
  plan: TimedPlan;
  editing: boolean;
  onSave: (plan: TimedPlan) => Promise<void>;
  onCancel: () => void;
};

export function TimedPlanEditor({ plan, editing, onSave, onCancel }: Props) {
  const [draft, setDraft] = useState(plan);
  const [phase, setPhase] = useState<TimedStep["phase"]>("work");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const choices =
    draft.kind === "hiit"
      ? guidedExercises
      : guidedExercises.filter(([id]) => Object.hasOwn(mobilityAreas, id));
  const editStep = (index: number, changes: Partial<TimedStep>) =>
    setDraft((current) => ({
      ...current,
      steps: current.steps.map((step, pos) =>
        index === pos ? { ...step, ...changes } : step,
      ),
    }));
  const move = (from: number, to: number) =>
    setDraft((current) => {
      const steps = current.steps.slice();
      [steps[from], steps[to]] = [steps[to], steps[from]];
      return { ...current, steps };
    });
  return (
    <form
      onSubmit={async (event) => {
        event.preventDefault();
        setError("");
        if (
          !draft.name.trim() ||
          !draft.steps.some((step) => step.phase === "work") ||
          draft.steps.some(
            (step) =>
              !step.title.trim() ||
              !Number.isInteger(step.seconds) ||
              step.seconds < 1 ||
              step.seconds > 600 ||
              (step.round !== undefined &&
                (!Number.isInteger(step.round) ||
                  step.round < 1 ||
                  step.round > 40)) ||
              (step.phase === "work" && !!step.exerciseId &&
                !guidedExercises.some(([id]) => id === step.exerciseId)),
          )
        ) {
          setError(
            "Vyplň název plánu, přiřaď alespoň jeden cvik a zkontroluj nastavení všech úseků.",
          );
          return;
        }
        setSaving(true);
        try {
          await onSave({
            ...draft,
            name: draft.name.trim(),
            steps: draft.steps.map((step) => ({
              ...step,
              title: step.title.trim(),
              exerciseId: timedStepExerciseId(step),
            })),
          });
        } finally {
          setSaving(false);
        }
      }}
    >
      <h3>{editing ? "Upravit nárazový plán" : "Nový nárazový plán"}</h3>
      <label className="stack-label">
        Název plánu
        <input
          required
          maxLength={100}
          value={draft.name}
          onChange={(event) => setDraft({ ...draft, name: event.target.value })}
        />
      </label>
      <label className="stack-label">
        Typ tréninku
        <select
          value={draft.kind}
          disabled={editing}
          onChange={(event) =>
            setDraft({
              ...draft,
              kind: event.target.value as TimedPlan["kind"],
            })
          }
        >
          <option value="mobility">Mobilita</option>
          <option value="hiit">HIIT</option>
        </select>
      </label>
      <label className="check-label"><input type="checkbox" checked={draft.regular??false} onChange={e=>setDraft({...draft,regular:e.target.checked})}/> Pravidelný trénink</label>
      <label className="stack-label">Skupina variant<input value={draft.group??""} onChange={e=>setDraft({...draft,group:e.target.value||undefined})}/></label>
      <label className="stack-label">Kategorie / ikona<select value={draft.category??draft.kind} onChange={e=>setDraft({...draft,category:e.target.value as TimedPlan["category"]})}><option value="mobility">Mobilita</option><option value="hiit">HIIT</option><option value="table-tennis">Stolní tenis</option><option value="footwork">Práce nohou</option></select></label>
      {draft.steps.map((step, index) => (
        <fieldset className="plan-item timed-edit-step" key={index}>
          <legend>
            {index + 1}. {phases[step.phase].title}
          </legend>
          {step.phase === "work" && (
            <label className="stack-label">
              Cvik z knihovny
              <select
                value={timedStepExerciseId(step) ?? ""}
                onChange={(event) => {
                  const exerciseId = event.target.value;
                  editStep(
                    index,
                    exerciseId
                      ? {
                          ...replaceTimedExercise(step, exerciseId),
                          originalExercise: null,
                        }
                      : {
                          exerciseId: undefined,
                          originalExercise: null,
                          title: "",
                          instruction: "",
                        },
                  );
                }}
              >
                <option value="">Vlastní cvik / pokyn</option>
                {choices.map(([id, exercise]) => (
                  <option key={id} value={id}>
                    {exercise.name}
                  </option>
                ))}
              </select>
            </label>
          )}
          <label className="stack-label">
            Název úseku
            <input
              required
              maxLength={120}
              value={step.title}
              onChange={(event) =>
                editStep(index, { title: event.target.value })
              }
            />
          </label>
          <label className="stack-label">
            Pokyn v časovači
            <textarea
              className="field"
              rows={2}
              maxLength={600}
              value={step.instruction}
              onChange={(event) =>
                editStep(index, { instruction: event.target.value })
              }
            />
          </label>
          <div className="form-grid">
            <label>
              Délka (s)
              <input
                type="number"
                min="1"
                max="600"
                required
                value={step.seconds || ""}
                onChange={(event) =>
                  editStep(index, { seconds: Number(event.target.value) })
                }
              />
            </label>
            {draft.kind === "hiit" && step.phase === "work" && (
              <label>
                Kolo (volitelné)
                <input
                  type="number"
                  min="1"
                  max="40"
                  value={step.round ?? ""}
                  onChange={(event) =>
                    editStep(index, {
                      round: event.target.value
                        ? Number(event.target.value)
                        : undefined,
                    })
                  }
                />
              </label>
            )}
          </div>
          <div className="workout-actions">
            <button
              type="button"
              className="text-button"
              disabled={index === 0}
              aria-label={`Posunout úsek ${index + 1} nahoru`}
              onClick={() => move(index, index - 1)}
            >
              <ArrowUp size={16} aria-hidden="true" /> Nahoru
            </button>
            <button
              type="button"
              className="text-button"
              disabled={index === draft.steps.length - 1}
              aria-label={`Posunout úsek ${index + 1} dolů`}
              onClick={() => move(index, index + 1)}
            >
              <ArrowDown size={16} aria-hidden="true" /> Dolů
            </button>
            <button
              type="button"
              className="text-button"
              aria-label={`Odebrat úsek ${index + 1}`}
              onClick={() =>
                setDraft({
                  ...draft,
                  steps: draft.steps.filter((_, pos) => pos !== index),
                })
              }
            >
              <Trash2 size={16} aria-hidden="true" /> Odebrat
            </button>
          </div>
        </fieldset>
      ))}
      <label className="stack-label">
        Typ nového úseku
        <select
          value={phase}
          onChange={(event) =>
            setPhase(event.target.value as TimedStep["phase"])
          }
        >
          {Object.entries(phases).map(([key, item]) => (
            <option key={key} value={key}>
              {item.title}
            </option>
          ))}
        </select>
      </label>
      <div className="workout-actions">
        <button
          type="button"
          className="secondary"
          disabled={draft.steps.length >= 40}
          onClick={() =>
            setDraft({
              ...draft,
              steps: [
                ...draft.steps,
                {
                  ...phases[phase],
                  phase,
                  seconds:
                    phase === "work" && draft.kind === "mobility"
                      ? 60
                      : phases[phase].seconds,
                },
              ],
            })
          }
        >
          <Plus size={16} aria-hidden="true" /> Přidat úsek
        </button>
        <button type="submit" className="primary" disabled={saving}>
          Uložit nárazový plán
        </button>
        <button type="button" className="text-button" onClick={onCancel}>
          Zpět k plánům
        </button>
      </div>
      {error && <p role="alert">{error}</p>}
    </form>
  );
}
