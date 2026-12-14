import {isRegularPlan} from "../../domain/planSchedule";
import { useState, type ReactNode } from "react";
import {useBackStep} from "../../domain/useBackStep";
import {PortablePlans} from "./PortablePlans";
import {timedPlans as availableTimedPlans} from "../../data/timedRoutines";
import { PlanLauncher } from "./PlanLauncher";
import { PlanTransfer, type PlanWrite } from "./PlanTransfer";
import type { Data } from "../../domain/data";
import { Archive, Dumbbell, Pencil, Plus, Trash2 } from "lucide-react";
import { PlanExerciseAccordion, PlanExerciseRow } from "./PlanExerciseRow";
import { planAlternatives, replacePlannedExercise } from "./planAlternatives";
import {
  catalogId,
  exerciseDatabase,
  exerciseGuideId,
  getExercise,
} from "../../data/exercises";
import type { BodyArea, Equipment, Ex, Workout } from "../../domain/data";
import { uid } from "../../domain/date";
import { loadLabels } from "../../domain/training";

type PlanProps = {
  workouts: Workout[];
  equipment: Equipment[];
  areas: Set<BodyArea>;
  onStart: (id: string) => void;
  onSave: (plan: Workout, original?: Workout) => Promise<boolean>;
  onArchive: (id: string, archived: boolean) => void;
  timedPlans: ReactNode;
  data: Data;
  write: PlanWrite;
  date: string;
  onStartTimed: (id:string)=>void;
  onResume: ()=>void;
  portableLaunch?:number;
  consumePortableLaunch?:()=>void;
};

export function PlanPage({
  workouts,
  equipment,
  areas,
  onStart,
  onSave,
  onArchive,
  timedPlans, data, date, onStartTimed, onResume, write,portableLaunch,consumePortableLaunch,
}: PlanProps) {
  const [editor, setEditor] = useState<{
    draft: Workout;
    original?: Workout;
  }>();
  useBackStep(!!editor,()=>{if(confirm("Zahodit neuložené změny plánu?"))setEditor(undefined);});
  const [error, setError] = useState("");
  const [loads, setLoads] = useState<Record<string, string>>({});
  const [newExercise, setNewExercise] = useState("");
  const open = (original?: Workout) => {
    setError("");
    setLoads({});
    setNewExercise("");
    setEditor({
      draft: original
        ? structuredClone(original)
        : { id: uid(), name: "", exercises: [] },
      original,
    });
  };
  if (editor) {
    const { draft, original } = editor;
    const update = (changes: Partial<Workout>) =>
      setEditor({ ...editor, draft: { ...draft, ...changes } });
    const editExercise = (id: string, changes: Partial<Ex>) =>
      update({
        exercises: draft.exercises.map((entry) =>
          entry.id === id ? { ...entry, ...changes } : entry,
        ),
      });
    return (
      <section className="page-section">
        <h1>{original ? "Upravit plán" : "Nový plán"}</h1>
        <form
          className="panel"
          onSubmit={async (event) => {
            event.preventDefault();
            if (
              !draft.name.trim() ||
              !draft.exercises.length ||
              draft.exercises.some(
                (e) =>
                  !e.name.trim() ||
                  !e.reps.trim() ||
                  !Number.isInteger(e.sets) ||
                  e.sets < 1 ||
                  e.sets > 30,
              )
            ) {
              setError(
                "Vyplň název plánu a u každého cviku název, cíl a 1 až 30 sérií.",
              );
              return;
            }
            const exercises = draft.exercises.map((ex) => {
              const input = loads[ex.id];
              if (input === undefined) return ex;
              const availableLoads = input.trim()
                ? input
                    .trim()
                    .split(/\s+/)
                    .map((value) => Number(value.replace(",", ".")))
                : undefined;
              return { ...ex, availableLoads };
            });
            if (
              exercises.some(
                (ex) =>
                  ex.availableLoads?.length &&
                  (!ex.availableLoadUnit ||
                    ex.availableLoads.some(
                      (load) => !Number.isFinite(load) || load < 0,
                    )),
              )
            ) {
              setError(
                "Zkontroluj jednotku a seznam dostupných zátěží oddělených mezerou.",
              );
              return;
            }
            if (
              await onSave(
                { ...draft, name: draft.name.trim(), exercises },
                original,
              )
            )
              setEditor(undefined);
          }}
        >
          <label className="stack-label">
            Název plánu
            <input
              value={draft.name}
              onChange={(event) => update({ name: event.target.value })}
            />
          </label>
          <label className="check-label"><input type="checkbox" checked={isRegularPlan(draft)} onChange={e=>update({regular:e.target.checked})}/> Pravidelný trénink</label>
          <label className="stack-label">Skupina variant<input value={draft.group??""} onChange={e=>update({group:e.target.value||undefined})}/></label>
          <label className="stack-label">
            Místo v týdenním rozvrhu
            <select
              value={draft.slot ?? ""}
              onChange={(event) =>
                update({
                  slot: (event.target.value || undefined) as Workout["slot"],
                })
              }
            >
              <option value="">Bez týdenního rozvrhu</option>
              <option value="A">Trénink A</option>
              <option value="B">Trénink B</option>
            </select>
          </label>
          {draft.slot && (
            <label className="check-label">
              <input
                type="checkbox"
                checked={draft.varied ?? false}
                onChange={(event) => update({ varied: event.target.checked })}
              />
              Střídat doplňky podle týdne
            </label>
          )}
          {draft.exercises.map((ex, index) => (
            <fieldset key={ex.id} className="plan-item">
              <legend>Cvik {index + 1}</legend>
              <label className="stack-label">
                Název cviku
                <input
                  value={ex.name}
                  onChange={(event) =>
                    editExercise(ex.id, {
                      name: event.target.value,
                      exerciseId: catalogId(ex),
                    })
                  }
                />
              </label>
              <label className="stack-label">
                Varianta z katalogu
                <select
                  value={catalogId(ex) ?? exerciseGuideId(ex) ?? ""}
                  onChange={(event) => {
                    const id = event.target.value;
                    const entry = getExercise(id);
                    editExercise(ex.id, {
                      exerciseId: id,
                      targetUnit: undefined,
                      targetWeight: undefined,
                      ...(entry && { name: entry.name }),
                    });
                  }}
                >
                  <option value="">Vlastní nebo historický název</option>
                  {Object.entries(exerciseDatabase).map(([id, exercise]) => (
                    <option key={id} value={id}>
                      {exercise.name}
                    </option>
                  ))}
                </select>
              </label>
              <div className="form-grid">
                <label>
                  Počet sérií
                  <input
                    type="number"
                    min="1"
                    max="30"
                    value={ex.sets || ""}
                    onChange={(event) =>
                      editExercise(ex.id, { sets: Number(event.target.value) })
                    }
                  />
                </label>
                <label>
                  Cíl a plánovaná zátěž
                  <input
                    value={ex.reps}
                    onChange={(event) =>
                      editExercise(ex.id, { reps: event.target.value })
                    }
                  />
                </label>
              </div>
              <label className="stack-label">
                Jednotka dostupných zátěží
                <select
                  value={ex.availableLoadUnit ?? ""}
                  onChange={(event) => {
                    const value = event.target.value as
                      | Ex["availableLoadUnit"]
                      | "";
                    editExercise(ex.id, {
                      availableLoadUnit: value || undefined,
                    });
                  }}
                >
                  <option value="">Vyber jednotku</option>
                  <option value="total">kg celkem</option>
                  <option value="per-hand">kg na ruku</option>
                  <option value="assistance">kg asistence</option>
                  <option value="landmine-plates">
                    kg kotoučů na konci osy
                  </option>
                </select>
              </label>
              <label className="stack-label">
                Dostupné zátěže nebo asistence (kg, oddělené mezerou)
                <input
                  value={loads[ex.id] ?? ex.availableLoads?.join(" ") ?? ""}
                  onChange={(event) =>
                    setLoads({ ...loads, [ex.id]: event.target.value })
                  }
                />
              </label>
              <button
                type="button"
                className="text-button"
                onClick={() =>
                  update({
                    exercises: draft.exercises.filter(
                      (entry) => entry.id !== ex.id,
                    ),
                  })
                }
              >
                <Trash2 size={16} /> Odebrat cvik
              </button>
            </fieldset>
          ))}
          <div className="plan-item">
            <label className="stack-label">
              Přidat cvik
              <select
                value={newExercise}
                onChange={(event) => setNewExercise(event.target.value)}
              >
                <option value="">Vlastní cvik</option>
                {Object.entries(exerciseDatabase).map(([id, exercise]) => (
                  <option key={id} value={id}>
                    {exercise.name}
                  </option>
                ))}
              </select>
            </label>
            <button
              type="button"
              className="secondary"
              onClick={() => {
                const entry = getExercise(newExercise);
                update({
                  exercises: [
                    ...draft.exercises,
                    {
                      id: uid(),
                      name: entry?.name ?? "",
                      sets: 3,
                      reps: "",
                      ...(entry && { exerciseId: newExercise }),
                    },
                  ],
                });
              }}
            >
              <Plus size={16} /> Přidat cvik
            </button>
          </div>
          {error && <p role="alert">{error}</p>}
          <button type="submit" className="primary">
            Uložit plán
          </button>
          <button
            type="button"
            className="secondary"
            onClick={() => setEditor(undefined)}
          >
            Zpět k plánům
          </button>
        </form>
      </section>
    );
  }
  const archived = workouts.filter((workout) => workout.archived);
  const activeWorkouts = workouts.filter((workout) => !workout.archived);
  if(data.planFormat===2)return <PortablePlans unified launch={portableLaunch} consumeLaunch={consumePortableLaunch} busy={false} layout={({regular,oneOff,management,resume})=><section className="page-section">{resume}<article className="panel"><h2>Pravidelné</h2><div className="training-grid">{regular}</div></article><article className="panel"><h2>Nárazové</h2><div className="training-grid">{oneOff}</div></article><details className="panel training-management"><summary>Správa tréninkových plánů</summary>{management}</details></section>}/>;
  return <PortablePlans launch={portableLaunch} consumeLaunch={consumePortableLaunch} busy={!!(data.draft||data.timedDraft)} legacy={[...workouts,...availableTimedPlans(data)]} layout={({regular,oneOff,management,resume})=>(
    <PlanExerciseAccordion>
      <section className="page-section">
        {(data.draft || data.timedDraft) && <button className="primary" onClick={onResume}>Pokračovat v tréninku</button>}{resume}
        <article className="panel"><h2>Pravidelné</h2><PlanLauncher data={data} date={date} regular={true} start={onStart} startTimed={onStartTimed} extra={regular}/></article>
        <article className="panel"><h2>Nárazové</h2><PlanLauncher data={data} date={date} regular={false} start={onStart} startTimed={onStartTimed} extra={oneOff}/></article>
        <details className="panel training-management"><summary>Správa tréninkových plánů</summary>
        {management}
        {timedPlans}
        {activeWorkouts.map((workout) => (
          <article className="panel plan-card" key={workout.id}>
            <div className="panel-head">
              <h2>{workout.name}</h2>
            </div>
            <div className="workout-actions">
              <button
                className="primary small"
                disabled={!workout.exercises.length}
                onClick={() => onStart(workout.id)}
              >
                <Dumbbell size={16} /> Trénovat
              </button>
              <button className="text-button" onClick={() => open(workout)}>
                <Pencil size={16} /> Upravit plán
              </button>
              {(!!workout.id) && (
                <button
                  className="text-button"
                  onClick={() => onArchive(workout.id, true)}
                >
                  <Archive size={16} /> Přesunout do archivu
                </button>
              )}
            </div>
            <PlanTransfer entry={{type:"strength",plan:workout}} write={write}/>
            {workout.exercises.map((ex) => {
              const guideId = exerciseGuideId(ex);
              return (
                <PlanExerciseRow
                  key={ex.id}
                  title={ex.name}
                  detail={`${ex.sets} × ${ex.reps}`}
                  guideId={guideId}
                  alternatives={planAlternatives(
                    guideId,
                    equipment,
                    areas,
                    "strength",
                    catalogId(ex),
                  )}
                  onSelect={(key) =>
                    onSave(
                      {
                        ...workout,
                        exercises: workout.exercises.map((item) =>
                          item.id === ex.id
                            ? replacePlannedExercise(item, key)
                            : item,
                        ),
                      },
                      workout,
                    )
                  }
                >
                  {ex.targetWeight !== undefined && ex.targetUnit && (
                    <p className="guide-focus">
                      Cílová zátěž {ex.targetWeight.toLocaleString("cs-CZ")}{" "}
                      {loadLabels[ex.targetUnit]}
                    </p>
                  )}
                </PlanExerciseRow>
              );
            })}
            {!workout.exercises.length && (
              <p className="muted">Přidej cviky do plánu.</p>
            )}
          </article>
        ))}
        {archived.length > 0 && (
          <details className="panel workout-plans">
            <summary>Archiv modelových plánů</summary>
            {archived.map((workout) => (
              <article className="personal-slot" key={workout.id}>
                <p>{workout.name}</p>
                {(!!workout.id) && (
                  <button
                    className="text-button"
                    onClick={() => onArchive(workout.id, false)}
                  >
                    Obnovit plán
                  </button>
                )}
              </article>
            ))}
          </details>
        )}
        <button type="button" className="secondary" onClick={() => open()}>
          <Plus size={17} /> Nový plán
        </button>
        </details>
      </section>
    </PlanExerciseAccordion>
  )}/>;
}
