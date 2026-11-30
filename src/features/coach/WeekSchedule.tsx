import { getExercise } from "../../data/exercises";
import { repetitionLabel } from "../../data/exerciseProfiles";
import type { CalendarEvent, Data } from "../../domain/data";
import { fmt, uid } from "../../domain/date";
import { chooseVariant, forgetPinnedVariant } from "../../engine/variants";
import { plannedExercises, strengthWeek } from "../../engine/weekly";

export function WeekSchedule({
  data,
  date,
  write,
  message,
  start,
}: {
  data: Data;
  date: string;
  write: (update: (data: Data) => Data) => Promise<boolean>;
  message: (text: string) => void;
  start: (id: string) => void;
}) {
  const week = strengthWeek(data, date);
  type Entry = (typeof week)[number];

  function add(entry: Entry) {
    const activity: CalendarEvent = {
      id: uid(),
      kind: "strength",
      title: entry.workout.name,
      workoutId: entry.workout.id,
      date: entry.day,
      durationMin: 45,
      recurrence: "none",
      intensity: "moderate",
      note: "",
    };
    void write((data) =>
      strengthWeek(data, date).some(
        (next) =>
          next.workout.id === entry.workout.id &&
          next.day === entry.day &&
          !next.assigned &&
          !next.blocked &&
          plannedExercises(next.workout, data, next.day).length,
      )
        ? { ...data, events: [...data.events, activity] }
        : data,
    ).then((saved) =>
      message(
        saved ? "Trénink je v kalendáři." : "Kalendář se mezitím změnil.",
      ),
    );
  }

  function changeOccurrence(entry: Entry, cancel = false) {
    const assigned = entry.assigned;
    const eventId = assigned?.event?.id;
    if (!assigned || !eventId) return;
    void write((data) => {
      const next = strengthWeek(data, date).find(
        (item) => item.assigned?.id === assigned.id,
      );
      const ref = data.draft?.calendarOccurrence;
      if (
        !next ||
        next.assigned?.status === "completed" ||
        (ref?.eventId === eventId &&
          ref.originalDate === assigned.originalDate) ||
        (cancel
          ? !next.ill
          : !entry.alternative || next.alternative !== entry.alternative)
      )
        return data;
      return {
        ...data,
        events: data.events.map((item) =>
          item.id === eventId
            ? {
                ...item,
                overrides: {
                  ...item.overrides,
                  [assigned.originalDate]: {
                    ...item.overrides?.[assigned.originalDate],
                    date: cancel ? assigned.date : entry.alternative,
                    status: cancel ? "cancelled" : "planned",
                  },
                },
              }
            : item,
        ),
      };
    }).then((saved) =>
      message(
        saved
          ? cancel
            ? "Termín byl zrušen."
            : "Trénink byl přesunut."
          : "Rozvrh nebo rozpracovaný trénink se mezitím změnil.",
      ),
    );
  }

  return (
    <div className="panel">
      <h2>Silový plán na tento týden</h2>
      {!week.length && (
        <p className="muted">
          Načti osobní nastavení nebo označ v editoru své plány jako A a B.
        </p>
      )}
      {week.map((entry) => {
        const {
          workout,
          day,
          details,
          caution,
          assigned,
          alternative,
          blocked,
          ill,
        } = entry;
        const completed = assigned?.status === "completed";
        const draftOccurrence = data.draft?.calendarOccurrence;
        const linkedDraft =
          !!draftOccurrence &&
          !!assigned?.event &&
          draftOccurrence.eventId === assigned.event.id &&
          draftOccurrence.originalDate === assigned.originalDate;
        const exercises =
          blocked || completed ? [] : plannedExercises(workout, data, day);
        return (
          <article className="personal-slot" key={workout.id}>
            <h3>
              {workout.name} · {fmt(day)}
            </h3>
            {!blocked && !completed && <p>{details}</p>}
            {caution && !completed && <p className="guide-focus">{caution}</p>}
            {completed && <p className="muted">Trénink je zaznamenaný.</p>}
            {assigned && !completed && <p className="muted">Je v kalendáři.</p>}
            {!blocked && !completed && !exercises.length && (
              <p className="muted">Pro aktuální omezení chybí vhodné cviky.</p>
            )}
            {!!exercises.length && (
              <ol className="weekly-exercises">
                {exercises.map(({ original, exercise, keys, pinned }) => {
                  const definition = getExercise(exercise.exerciseId);
                  const canEdit = day >= date && !data.draft;
                  return (
                    <li key={original.id}>
                      <b>{exercise.name}</b>
                      <small>
                        {exercise.sets} × {exercise.reps} ·{" "}
                        {repetitionLabel(
                          definition?.repetitionUnit,
                          definition?.perSide,
                        )}
                      </small>
                      {canEdit && keys.length > 1 && (
                        <label>
                          Vyměnit cvik
                          <select
                            aria-label={"Vyměnit: " + exercise.name}
                            value={exercise.exerciseId ?? keys[0]}
                            onChange={(event) => {
                              const key = event.target.value;
                              void write((current) =>
                                chooseVariant(
                                  current,
                                  workout.id,
                                  original.id,
                                  key,
                                  day,
                                  false,
                                ),
                              ).then((saved) =>
                                message(
                                  saved
                                    ? "Varianta pro tento týden uložena."
                                    : "Variantu teď nelze použít.",
                                ),
                              );
                            }}
                          >
                            {keys.map((key) => (
                              <option key={key} value={key}>
                                {getExercise(key)?.name}
                              </option>
                            ))}
                          </select>
                        </label>
                      )}
                      {canEdit && (pinned || keys.length > 1) && (
                        <button
                          className="text-button"
                          onClick={() => {
                            const key = exercise.exerciseId ?? keys[0];
                            void write((current) =>
                              pinned
                                ? forgetPinnedVariant(
                                    current,
                                    workout.id,
                                    original.id,
                                  )
                                : chooseVariant(
                                    current,
                                    workout.id,
                                    original.id,
                                    key,
                                    day,
                                    true,
                                  ),
                            ).then((saved) =>
                              message(
                                saved
                                  ? "Předvolba uložena."
                                  : "Předvolbu se nepodařilo uložit.",
                              ),
                            );
                          }}
                        >
                          {pinned
                            ? "Zrušit ponechání"
                            : "Ponechat v dalších týdnech"}
                        </button>
                      )}
                    </li>
                  );
                })}
              </ol>
            )}
            <div className="workout-actions">
              {!assigned && day >= date && !!exercises.length && (
                <button className="text-button" onClick={() => add(entry)}>
                  Přidat do kalendáře
                </button>
              )}
              {day === date && !!exercises.length && (
                <button
                  className="primary small"
                  onClick={() => start(workout.id)}
                >
                  Zahájit trénink
                </button>
              )}
              {assigned?.event && alternative && !linkedDraft && (
                <button
                  className="text-button"
                  onClick={() => changeOccurrence(entry)}
                >
                  Přesunout na {fmt(alternative)}
                </button>
              )}
              {assigned?.event && ill && !completed && !linkedDraft && (
                <button
                  className="text-button"
                  onClick={() => changeOccurrence(entry, true)}
                >
                  Zrušit tento termín
                </button>
              )}
            </div>
          </article>
        );
      })}
    </div>
  );
}
