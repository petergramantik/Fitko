import { useEffect, useRef, useState } from "react";
import { ExerciseGuide } from "../../components/ExerciseGuide";
import { timedStepExerciseId } from "../../data/timedRoutines";
import { timedLabels } from "../../domain/calendar";
import type { TimedDraft } from "../../domain/data";
import {
  endTimedDraft,
  nextTimedStep,
  pauseTimedDraft,
  phaseRemaining,
} from "../../domain/timed";

type Props = {
  draft: TimedDraft;
  blocked?: string;
  onEdit: (update: (draft: TimedDraft) => TimedDraft) => Promise<boolean>;
  onSave: (rpe?: number) => Promise<void>;
  onDiscard: () => Promise<void>;
};
const clock = (ms: number) => {
  const seconds = Math.ceil(ms / 1000);
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
};

export function TimedWorkout({
  draft,
  blocked,
  onEdit,
  onSave,
  onDiscard,
}: Props) {
  const [now, setNow] = useState(Date.now);
  const [rpe, setRpe] = useState("");
  const [busy, setBusy] = useState(false);
  const pending = useRef(false);
  const { activeSince, stepIndex } = draft;
  const remaining = phaseRemaining(draft, now);
  const step = draft.steps[stepIndex];
  const exerciseId = step && timedStepExerciseId(step);
  const next = draft.steps[stepIndex + 1];
  const lastRound = Math.max(0, ...draft.steps.map((step) => step.round ?? 0));
  const total = draft.steps.filter((step) => step.phase === "work").length;

  useEffect(() => {
    if (activeSince === undefined) return;
    let attempted = false;
    let released = false;
    let wake: WakeLockSentinel | undefined;
    const matches = (current: TimedDraft) =>
      current.activeSince === activeSince && current.stepIndex === stepIndex;
    const tick = () => {
      const time = Date.now();
      setNow(time);
      const hidden = document.visibilityState === "hidden";
      if (
        attempted ||
        pending.current ||
        (!blocked && !hidden && phaseRemaining(draft, time) > 0)
      )
        return;
      attempted = true;
      void onEdit((current) => {
        if (!matches(current)) return current;
        if (blocked || hidden) return pauseTimedDraft(current, time);
        const elapsedSinceEnd = time - activeSince - current.remainingMs;
        return nextTimedStep(current, time, elapsedSinceEnd < 2000);
      });
    };
    tick();
    if (
      !blocked &&
      navigator.wakeLock &&
      document.visibilityState === "visible"
    ) {
      void navigator.wakeLock
        .request("screen")
        .then((lock) => {
          if (released) void lock.release();
          else wake = lock;
        })
        .catch(() => {});
    }
    const interval = window.setInterval(tick, 200);
    document.addEventListener("visibilitychange", tick);
    return () => {
      released = true;
      void wake?.release();
      window.clearInterval(interval);
      document.removeEventListener("visibilitychange", tick);
    };
  }, [draft, activeSince, stepIndex, blocked, onEdit]);

  const perform = async (action: () => Promise<unknown>) => {
    if (pending.current) return;
    pending.current = true;
    setBusy(true);
    try {
      await action();
    } finally {
      pending.current = false;
      setBusy(false);
      setNow(Date.now());
    }
  };

  return (
    <section className="page-section">
      <h1>{draft.name ?? timedLabels[draft.kind]}</h1>
      <article className="panel timed-player">
        {step ? (
          <>
            {step.round && (
              <p className="muted">
                Kolo {step.round} z {lastRound}
              </p>
            )}
            {draft.kind === "mobility" && step.phase === "work" && (
              <p className="muted">
                Cvik{" "}
                {
                  draft.steps
                    .slice(0, stepIndex + 1)
                    .filter((item) => item.phase === "work").length
                }{" "}
                z {total}
              </p>
            )}
            <h2>{step.title}</h2>
            <strong
              role="timer"
              aria-label="Zbývající čas"
              className="timed-clock"
            >
              {clock(remaining)}
            </strong>
            {!!step.instruction && <p>{step.instruction}</p>}
            {next && (
              <p className="muted">
                Následuje{" "}
                {next.phase === "rest"
                  ? (draft.steps[stepIndex + 2]?.title ?? next.title)
                  : next.title}
              </p>
            )}
            {blocked && (
              <p className="guide-focus" role="status">
                {blocked}
              </p>
            )}
            <div className="workout-actions">
              {activeSince === undefined ? (
                <button
                  className="primary"
                  disabled={busy || !!blocked}
                  onClick={() =>
                    void perform(() =>
                      onEdit((current) => {
                        if (current.activeSince !== undefined) return current;
                        const time = Date.now();
                        return current.remainingMs > 0
                          ? { ...current, activeSince: time }
                          : nextTimedStep(current, time, true);
                      }),
                    )
                  }
                >
                  {draft.elapsedMs ? "Pokračovat" : "Spustit časovač"}
                </button>
              ) : (
                <button
                  className="primary"
                  disabled={busy}
                  onClick={() =>
                    void perform(() =>
                      onEdit((current) => pauseTimedDraft(current, Date.now())),
                    )
                  }
                >
                  Pozastavit
                </button>
              )}
              <button
                className="text-button"
                disabled={busy || !!blocked}
                onClick={() =>
                  void perform(() =>
                    onEdit((current) =>
                      current.stepIndex === stepIndex
                        ? nextTimedStep(
                            current,
                            Date.now(),
                            activeSince !== undefined,
                          )
                        : current,
                    ),
                  )
                }
              >
                {step.phase === "rest" ? "Přeskočit pauzu" : "Další krok"}
              </button>
              <button
                className="text-button"
                disabled={busy}
                onClick={() =>
                  void perform(() =>
                    onEdit((current) => endTimedDraft(current, Date.now())),
                  )
                }
              >
                Ukončit a zobrazit souhrn
              </button>
            </div>
            {exerciseId && (
              <details
                className="exercise-guide timed-technique"
                key={stepIndex}
              >
                <summary>
                  <span>Technika provedení</span>
                </summary>
                <ExerciseGuide exerciseId={exerciseId} />
              </details>
            )}
          </>
        ) : (
          <>
            <h2>Souhrn tréninku</h2>
            <p>
              {draft.completedIntervals} z {total} celých úseků ·{" "}
              {clock(draft.elapsedMs)}
            </p>
            <form
              onSubmit={(event) => {
                event.preventDefault();
                void perform(() =>
                  onSave(rpe === "" ? undefined : Number(rpe)),
                );
              }}
            >
              <label className="stack-label">
                Náročnost RPE (0–10, volitelné)
                <input
                  type="number"
                  min="0"
                  max="10"
                  step="1"
                  value={rpe}
                  onChange={(event) => setRpe(event.target.value)}
                />
              </label>
              {!!draft.elapsedMs && (
                <button className="primary" type="submit" disabled={busy}>
                  Uložit aktivitu
                </button>
              )}
            </form>
            <button
              className="text-button"
              disabled={busy}
              onClick={() => void perform(onDiscard)}
            >
              Zavřít bez uložení
            </button>
          </>
        )}
      </article>
    </section>
  );
}
