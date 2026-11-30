import { useState } from "react";
import { hiitRounds, routineSteps } from "../../data/timedRoutines";
import { timedLabels } from "../../domain/calendar";
import type { TimedDraft, TimedKind } from "../../domain/data";
import type { timedReadiness } from "../../engine/timedReadiness";

type Props = {
  readiness: ReturnType<typeof timedReadiness>;
  draft?: TimedDraft | null;
  onStart: (kind: TimedKind, work: number, rest: number) => Promise<void>;
  onResume: () => void;
};

export function TimedPlans({ readiness, draft, onStart, onResume }: Props) {
  const [work, setWork] = useState("20");
  const [rest, setRest] = useState("30");
  const [saving, setSaving] = useState(false);
  const start = async (kind: TimedKind) => {
    setSaving(true);
    try {
      await onStart(kind, Number(work), Number(rest));
    } finally {
      setSaving(false);
    }
  };
  const workSeconds = Number(work);
  const restSeconds = Number(rest);
  const estimated = routineSteps(
    "hiit",
    workSeconds,
    restSeconds,
    readiness.areas,
  ).reduce((sum, step) => sum + step.seconds, 0);
  const mobilityMinutes = Math.round(
    routineSteps("mobility", 0, 0, readiness.areas).reduce(
      (sum, step) => sum + step.seconds,
      0,
    ) / 60,
  );
  return (
    <section className="panel timed-plans">
      <h2>Nárazové tréninky</h2>
      {draft && (
        <button className="primary small" onClick={onResume}>
          Pokračovat v rozpracovaném tréninku
        </button>
      )}
      <details className="exercise-guide">
        <summary>
          <span>{timedLabels.mobility}</span>
          {mobilityMinutes > 0 && <small>{mobilityMinutes} min</small>}
        </summary>
        <p>
          Klidná sestava bez zátěže. Pohybuj se pomalu v bezbolestném rozsahu a
          nezadržuj dech.
        </p>
        <ul className="timed-moves">
          {readiness.mobility.map((step) => (
            <li key={step.title}>{step.title}</li>
          ))}
        </ul>
        {readiness.blocked.mobility && (
          <p className="guide-focus">{readiness.blocked.mobility}</p>
        )}
        {!draft && (
          <button
            type="button"
            className="primary small"
            disabled={saving || !!readiness.blocked.mobility}
            onClick={() => void start("mobility")}
          >
            Zahájit mobilitu
          </button>
        )}
        <p className="muted">
          <a
            href="https://leedscommunityhealthcare.nhs.uk/our-services-a-z/physiotherapy-ican/physiotherapy-exercises-ican-physio/"
            target="_blank"
            rel="noreferrer"
          >
            NHS · Mobilita páteře a kyčlí
          </a>
        </p>
      </details>
      <details className="exercise-guide">
        <summary>
          <span>{timedLabels.hiit}</span>
          <small>5 kol</small>
        </summary>
        <ol className="timed-moves">
          {hiitRounds.map((round) => (
            <li key={round[1].title}>
              {round.map((move) => move.title).join(" · ")}
            </li>
          ))}
        </ol>
        <p>
          Zvol lehkou zátěž, se kterou zvládáš snatch i tlak nad hlavu. Při
          ztrátě techniky interval ukonči nebo přeskoč.
        </p>
        {readiness.advice && !readiness.blocked.hiit && (
          <p className="guide-focus">{readiness.advice}</p>
        )}
        {readiness.blocked.hiit && (
          <p className="guide-focus">{readiness.blocked.hiit}</p>
        )}
        {!draft && (
          <form
            onSubmit={(event) => {
              event.preventDefault();
              void start("hiit");
            }}
          >
            <div className="form-grid">
              <label>
                Práce (s)
                <input
                  type="number"
                  required
                  min="10"
                  max="60"
                  step="1"
                  value={work}
                  onChange={(event) => setWork(event.target.value)}
                />
              </label>
              <label>
                Pauza (s)
                <input
                  type="number"
                  required
                  min="10"
                  max="120"
                  step="1"
                  value={rest}
                  onChange={(event) => setRest(event.target.value)}
                />
              </label>
            </div>
            <p className="muted">
              Asi {Math.round(estimated / 60)} min včetně rozcvičení a
              zklidnění.
            </p>
            <button
              type="submit"
              className="primary small"
              disabled={saving || !!readiness.blocked.hiit}
            >
              Zahájit HIIT
            </button>
          </form>
        )}
        <p className="muted">
          <a
            href="https://journals.physiology.org/doi/10.1152/advan.00315.2025"
            target="_blank"
            rel="noreferrer"
          >
            American Physiological Society · Intervaly
          </a>
          {" · "}
          <a
            href="https://www.crossfit.com/essentials/the-kettlebell-snatch"
            target="_blank"
            rel="noreferrer"
          >
            Technika kettlebell snatche
          </a>
        </p>
      </details>
    </section>
  );
}
