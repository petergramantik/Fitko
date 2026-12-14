import { useState } from "react";
import {useBackStep} from "../../domain/useBackStep";
import { PlanTransfer } from "./PlanTransfer";
import { Archive, Copy, Pencil, Plus } from "lucide-react";
import { PlanExerciseRow } from "./PlanExerciseRow";
import {
  applyTimedAlternative,
  originalTimedExercise,
  planAlternatives,
} from "./planAlternatives";
import {
  timedPlans,
  timedStepExerciseId,
} from "../../data/timedRoutines";
import type { Data, TimedDraft, TimedPlan } from "../../domain/data";
import { uid } from "../../domain/date";
import type { timedReadiness } from "../../engine/timedReadiness";
import { TimedPlanEditor } from "./TimedPlanEditor";

type Props = {
  data: Data;
  write: (update: (data: Data) => Data) => Promise<boolean>;
  readiness: ReturnType<typeof timedReadiness>;
  draft?: TimedDraft | null;
  onStart: (planId: string) => Promise<void>;
  onResume: () => void;
};

export function TimedPlans({
  data,
  write,
  readiness,
  draft,
  onStart,
  onResume,
}: Props) {
  const [editor, setEditor] = useState<{
    plan: TimedPlan;
    original?: TimedPlan;
  }>();
  useBackStep(!!editor,()=>{if(confirm("Zahodit neuložené změny plánu?"))setEditor(undefined);});
  const [status, setStatus] = useState("");
  const [starting, setStarting] = useState(false);
  const plans = timedPlans(data);
  const archived = plans.filter((plan) => plan.archived);

  const save = async (plan: TimedPlan, original?: TimedPlan) => {
    const saved = await write((current) => {
      const list = timedPlans(current);
      const existing = list.find((item) => item.id === plan.id);
      if (
        original
          ? JSON.stringify(existing) !== JSON.stringify(original)
          : existing
      )
        return current;
      return {
        ...current,
        timedPlans: original
          ? list.map((item) => (item.id === plan.id ? plan : item))
          : [...list, plan],
      };
    });
    setStatus(
      saved
        ? plan.archived
          ? "Plán je v archivu."
          : "Plán uložen."
        : "Plán se nepodařilo uložit. Zkontroluj aktuální data.",
    );
    return saved;
  };
  const edit = (plan: TimedPlan, original?: TimedPlan) => {
    setStatus("");
    setEditor({ plan: structuredClone(plan), original });
  };
  const start = async (id: string) => {
    setStarting(true);
    try {
      await onStart(id);
    } finally {
      setStarting(false);
    }
  };
  return (
    <section className="panel timed-plans">
      <h2>Časované tréninky</h2>
      {editor ? (
        <TimedPlanEditor
          plan={editor.plan}
          editing={!!editor.original}
          onCancel={() => setEditor(undefined)}
          onSave={async (plan) => {
            if (await save(plan, editor.original)) setEditor(undefined);
          }}
        />
      ) : (
        <>
          {draft && (
            <button className="primary small" onClick={onResume}>
              Pokračovat v rozpracovaném tréninku
            </button>
          )}
          {plans
            .filter((plan) => !plan.archived)
            .map((plan) => {
              const steps = plan.steps;
              const hasWork = steps.some((step) => step.phase === "work");
              const minutes =
                steps.reduce((sum, step) => sum + step.seconds, 0) / 60;
              const reason = readiness.ill
                ? readiness.illness
                : plan.kind === "hiit"
                  ? readiness.hiitBlock(minutes)
                  : readiness.areas.size
                    ? "Aktivní zdravotní omezení – zvaž úpravu cviků."
                    : undefined;
              return (
                <details className="exercise-guide timed-plan" key={plan.id}>
                  <summary>
                    <span>{plan.name}</span>
                    {hasWork && (
                      <small>
                        {Math.round(minutes)
                          ? Math.round(minutes) + " min"
                          : "do 1 min"}
                      </small>
                    )}
                  </summary>
                  {reason && <p className="guide-focus">{reason} Spuštění je možné i přes doporučení.</p>}
                  {readiness.advice && plan.kind === "hiit" && !reason && (
                    <p className="guide-focus">{readiness.advice}</p>
                  )}
                  {hasWork &&
                    plan.kind === "mobility" &&
                    steps.length !== plan.steps.length && (
                      <p className="muted">
                        Výběr cviků je upravený podle aktuálního omezení.
                      </p>
                    )}
                  {plan.kind === "hiit" && (
                    <p>
                      Zvol lehkou zátěž a při ztrátě techniky úsek ukonči nebo
                      přeskoč.
                    </p>
                  )}
                  <div className="workout-actions">
                    {!draft && (
                      <button
                        className="primary small"
                        disabled={starting || !hasWork}
                        onClick={() => void start(plan.id)}
                      >
                        {plan.kind === "hiit"
                          ? "Zahájit HIIT"
                          : "Zahájit mobilitu"}
                      </button>
                    )}
                    <button
                      className="text-button"
                      onClick={() => edit(plan, plan)}
                    >
                      <Pencil size={16} aria-hidden="true" /> Upravit plán
                    </button>
                    <button
                      className="text-button"
                      onClick={() =>
                        edit({
                          ...plan,
                          id: uid(),
                          name: plan.name + " – kopie",
                        })
                      }
                    >
                      <Copy size={16} aria-hidden="true" /> Kopírovat
                    </button>
                    <button
                      className="text-button"
                      onClick={() =>
                        void save({ ...plan, archived: true }, plan)
                      }
                    >
                      <Archive size={16} aria-hidden="true" /> Archivovat
                    </button>
                  </div>
                  <PlanTransfer entry={{type:"timed",plan}} write={write}/>
                  <ol className="timed-moves">
                    {steps.map((step) => {
                      const index = plan.steps.indexOf(step);
                      const exerciseId = timedStepExerciseId(step);
                      const original =
                        step.phase === "work"
                          ? originalTimedExercise(plan, index)
                          : undefined;
                      return (
                        <li key={index}>
                          {step.phase === "work" ? (
                            <PlanExerciseRow
                              title={step.title}
                              detail={step.seconds + " s"}
                              guideId={exerciseId}
                              originalExercise={original}
                              alternatives={planAlternatives(
                                exerciseId,
                                data.equipment ?? [],
                                readiness.areas,
                                plan.kind,
                                undefined,
                                original?.exerciseId,
                              )}
                              onSelect={(key) =>
                                save(
                                  {
                                    ...plan,
                                    steps: plan.steps.map((item, pos) =>
                                      pos === index
                                        ? applyTimedAlternative(
                                            item,
                                            key,
                                            original,
                                          )
                                        : item,
                                    ),
                                  },
                                  plan,
                                )
                              }
                            />
                          ) : (
                            <span>
                              {step.title} · {step.seconds} s
                            </span>
                          )}
                        </li>
                      );
                    })}
                  </ol>
                </details>
              );
            })}
          {archived.length > 0 && (
            <details className="exercise-guide">
              <summary>
                <span>Archiv nárazových plánů</span>
              </summary>
              {archived.map((plan) => (
                <div className="personal-slot" key={plan.id}>
                  <b>{plan.name}</b>
                  <button
                    className="text-button"
                    onClick={() =>
                      void save({ ...plan, archived: false }, plan)
                    }
                  >
                    Obnovit plán
                  </button>
                </div>
              ))}
            </details>
          )}
          <button
            className="secondary small timed-new"
            onClick={() =>
              edit({ id: uid(), name: "", kind: "mobility", steps: [] })
            }
          >
            <Plus size={16} aria-hidden="true" /> Nový nárazový plán
          </button>
        </>
      )}
      {status && <p role="status">{status}</p>}
    </section>
  );
}
