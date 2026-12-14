import { isReset } from "../../data/ttReset";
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
  onSave: (rpe?: number, note?: string) => Promise<void>;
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
  const reset = isReset(draft.planId)||draft.category==="table-tennis"||draft.category==="footwork";
  const foot = draft.category==="footwork"||draft.planId?.includes("-foot");
  const [ratings, setRatings] = useState([3,3,7,7]);
  const [stiffnessTime, setStiffnessTime] = useState("");
  const [cue, setCue] = useState("");
  const [voice, setVoice] = useState(true);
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
    if (!reset || activeSince === undefined || !step) return;
    let timer: number | undefined;
    let cancelled = false;
    const say = (message: string) => {
      if (voice && "speechSynthesis" in window) {
        const utterance = new SpeechSynthesisUtterance(message);
        utterance.lang = "cs-CZ"; window.speechSynthesis.cancel(); window.speechSynthesis.speak(utterance);
      }
    };
    say(step.title);
    if (step.title === "Reakce na povel") {
      const level = Number(/Úroveň (\d)/.exec(step.instruction)?.[1] ?? 1);
      const schedule = () => {
        timer = window.setTimeout(() => {
          if (cancelled || document.hidden) return;
          const direction = ["Vlevo","Střed","Vpravo"][Math.floor(Math.random()*3)];
          setCue(direction); say(direction); schedule();
        },  Math.max(1500, 3000 - (level-1)*500) + Math.random()*1000);
      };
      schedule();
    }
    return () => { cancelled = true; window.clearTimeout(timer); if ("speechSynthesis" in window) window.speechSynthesis.cancel(); };
  }, [reset, activeSince, stepIndex, blocked, voice, step]);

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
        (!hidden && phaseRemaining(draft, time) > 0)
      )
        return;
      attempted = true;
      void onEdit((current) => {
        if (!matches(current)) return current;
        if (hidden) return pauseTimedDraft(current, time);
        const elapsedSinceEnd = time - activeSince - current.remainingMs;
        return nextTimedStep(current, time, elapsedSinceEnd < 2000);
      });
    };
    tick();
    if (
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
      <details className="panel"><summary>Přehled tréninku</summary><p>{Math.round(draft.steps.reduce((n,s)=>n+s.seconds,0)/60)} min · {draft.steps.length} úseků</p><ol className="timed-moves">{draft.steps.map((s,i)=><li key={i}><b>{s.title} · {s.seconds} s</b><p>{s.instruction}</p>{i>=stepIndex&&activeSince===undefined&&<label>Délka (s)<input type="number" min="1" max="600" value={s.seconds} onChange={e=>{const n=Number(e.target.value);if(Number.isInteger(n)&&n>=1&&n<=600)void onEdit(current=>{if(current.activeSince!==undefined||i<current.stepIndex||(i===current.stepIndex&&current.remainingMs!==current.steps[i].seconds*1000))return current;return {...current,steps:current.steps.map((s,j)=>j===i?{...s,seconds:n}:s),remainingMs:i===current.stepIndex?n*1000:current.remainingMs};});}}/></label>}</li>)}</ol></details>
      <button className="text-button" disabled={busy} onClick={()=>{if(confirm("Zrušit rozpracovaný trénink bez uložení?"))void perform(onDiscard);}}>Zrušit trénink</button>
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
            {reset && <label><input type="checkbox" checked={voice} onChange={e=>setVoice(e.target.checked)}/> Hlasové povely</label>}
            {step.title === "Reakce na povel" && activeSince !== undefined && <h2 aria-live="polite">{cue || "Připrav se"}</h2>}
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
                  disabled={busy}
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
                disabled={busy}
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
                  onSave(rpe === "" ? undefined : Number(rpe), reset ? "Reset: "+(ratings[0]<=3 && ratings[1]<=4 && ratings[2]>=7 && (!foot || ratings[3]>=7) ? "dobrý" : "opakovat")+" | "+(foot ? "Ztuhlost, únava, rychlost, koordinace" : "Napětí, únava, uvolnění") +": "+ratings.slice(0,foot?4:3).join("/10, ")+"/10"+(!foot && stiffnessTime ? " | Tuhnutí po "+stiffnessTime+" s" : "") : undefined),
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
              {reset && <div>
                {(foot ? ["Ztuhlost nohou","Únava nohou","Rychlost","Koordinace"] : ["Napětí úchopu","Únava předloktí","Uvolnění mezi údery"]).map((label,i)=><label className="stack-label" key={label}>{label}: {ratings[i]}/10<input type="range" min="0" max="10" value={ratings[i]} onChange={e=>setRatings(old=>old.map((n,j)=>j===i?Number(e.target.value):n))}/></label>)}
                {!foot && <label className="stack-label">Nástup tuhnutí (s, volitelné)<input type="number" min="0" max="900" value={stiffnessTime} onChange={e=>setStiffnessTime(e.target.value)}/></label>}
              </div>}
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
