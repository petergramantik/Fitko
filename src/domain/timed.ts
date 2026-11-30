import type { Session, TimedDraft } from "./data.ts";

export function phaseRemaining(draft: TimedDraft, now: number) {
  const activeMs =
    draft.activeSince === undefined ? 0 : Math.max(0, now - draft.activeSince);
  return Math.max(0, draft.remainingMs - activeMs);
}

export function pauseTimedDraft(draft: TimedDraft, now: number): TimedDraft {
  if (draft.activeSince === undefined) return draft;
  const remainingMs = phaseRemaining(draft, now);
  return {
    ...draft,
    remainingMs,
    activeSince: undefined,
    elapsedMs: draft.elapsedMs + draft.remainingMs - remainingMs,
  };
}

export function nextTimedStep(
  draft: TimedDraft,
  now: number,
  runNext: boolean,
): TimedDraft {
  const current = draft.steps[draft.stepIndex];
  if (!current) return draft;
  const paused = pauseTimedDraft(draft, now);
  const stepIndex = draft.stepIndex + 1;
  const next = draft.steps[stepIndex];
  return {
    ...paused,
    stepIndex,
    remainingMs: (next?.seconds ?? 0) * 1000,
    activeSince: next && runNext ? now : undefined,
    completedIntervals:
      paused.completedIntervals +
      Number(current.phase === "work" && paused.remainingMs === 0),
  };
}

export function recordedTimedSession(
  draft: TimedDraft,
  rpe?: number,
): Session | undefined {
  if (!draft.elapsedMs) return;
  return {
    id: draft.id,
    date: draft.date,
    workoutId: draft.planId ?? "timed-" + draft.kind,
    logs: {},
    note: "",
    durationMin: Math.max(0.1, Math.round(draft.elapsedMs / 6000) / 10),
    rpe,
    timedActivity: {
      kind: draft.kind,
      ...(draft.name && { name: draft.name, steps: draft.steps }),
      completedIntervals: draft.completedIntervals,
      totalIntervals: draft.steps.filter((step) => step.phase === "work")
        .length,
    },
  };
}

export function endTimedDraft(draft: TimedDraft, now: number): TimedDraft {
  const next = nextTimedStep(draft, now, false);
  return { ...next, stepIndex: draft.steps.length, remainingMs: 0 };
}
