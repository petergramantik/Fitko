import { useState } from "react";
import type { CalendarEvent, Data } from "../../domain/data";
import { fmt, uid } from "../../domain/date";
import { loadLabels } from "../../domain/training";
import {
  changeTrainingTarget,
  strengthWeek,
  undoTrainingTarget,
  weeklyProgress,
} from "../../engine/weekly";
import { localModel, summarizeWeek } from "./localModel";

export function CoachPage({
  data,
  date,
  write,
}: {
  data: Data;
  date: string;
  write: (update: (data: Data) => Data) => Promise<boolean>;
}) {
  const [message, setMessage] = useState("");
  const [summary, setSummary] = useState<{ key: string; text: string }>();
  const [generating, setGenerating] = useState(false);
  const week = strengthWeek(data, date);
  const review = weeklyProgress(data, date);
  const metrics = JSON.stringify({
    pocetSilovychTreninku: review.sessions.length,
    zaznamenaneMinuty: Math.round(
      review.sessions.reduce(
        (sum, session) => sum + (session.durationMin ?? 0),
        0,
      ),
    ),
    dnySeZaznamenanymStavem: review.checkins.length,
    cvikySNalezenouProgresi: review.suggestions.length,
  });
  return (
    <section className="page-section">
      <h1>Trenér</h1>
      <div className="panel">
        <h2>Silový plán na tento týden</h2>
        {!week.length && (
          <p className="muted">
            Nejdřív načti osobní nastavení nebo označ v editoru dva plány jako A
            a B.
          </p>
        )}
        {week.map(
          ({ workout, day, details, caution, assigned, alternative }) => (
            <article className="personal-slot" key={workout.id}>
              <h3>
                {workout.name} · {fmt(day)}
              </h3>
              <p>{details}</p>
              {caution && <p className="guide-focus">{caution}</p>}
              {assigned ? (
                <p className="muted">
                  {assigned.status === "completed"
                    ? "Trénink je zaznamenaný."
                    : "Je v kalendáři."}
                </p>
              ) : (
                day >= date && (
                  <button
                    className="text-button"
                    onClick={() => {
                      const event: CalendarEvent = {
                        id: uid(),
                        kind: "strength",
                        title: workout.name,
                        workoutId: workout.id,
                        date: day,
                        durationMin: 45,
                        recurrence: "none",
                        intensity: "moderate",
                        note: details,
                      };
                      void write((current) =>
                        strengthWeek(current, date).some(
                          (known) =>
                            known.workout.id === workout.id &&
                            known.day === day &&
                            !known.assigned,
                        )
                          ? { ...current, events: [...current.events, event] }
                          : current,
                      ).then((saved) =>
                        setMessage(
                          saved
                            ? "Trénink je v kalendáři."
                            : "Kalendář se mezitím změnil.",
                        ),
                      );
                    }}
                  >
                    Přidat do kalendáře
                  </button>
                )
              )}
              {assigned?.event && alternative && (
                <button
                  className="text-button"
                  onClick={() => {
                    const eventId = assigned.event!.id;
                    const original = assigned.originalDate;
                    void write((current) => {
                      if (
                        !strengthWeek(current, date).some(
                          (entry) =>
                            entry.assigned?.id === assigned.id &&
                            entry.alternative === alternative,
                        )
                      )
                        return current;
                      return {
                        ...current,
                        events: current.events.map((event) =>
                          event.id === eventId
                            ? {
                                ...event,
                                overrides: {
                                  ...event.overrides,
                                  [original]: {
                                    ...event.overrides?.[original],
                                    date: alternative,
                                    status: "planned",
                                  },
                                },
                              }
                            : event,
                        ),
                      };
                    }).then((saved) =>
                      setMessage(
                        saved
                          ? "Trénink byl přesunut."
                          : "Kalendář se mezitím změnil.",
                      ),
                    );
                  }}
                >
                  Přesunout na {fmt(alternative)}
                </button>
              )}
            </article>
          ),
        )}
      </div>
      <div className="panel">
        <h2>Posledních 7 dní</h2>
        <p>
          {fmt(review.start)} až {fmt(date)} · {review.sessions.length} silové
          tréninky · {review.checkins.length} záznamů regenerace
        </p>
        {review.caution && (
          <p className="guide-focus">
            V posledním týdnu je zaznamenaná nemoc, zhoršená bolest nebo
            omezení. Zvyšování zátěže odlož.
          </p>
        )}
        {!review.caution && !review.suggestions.length && (
          <p className="muted">
            Až ve všech sériích dosáhneš horní hranice s rezervou a stabilní
            technikou, trenér ověří dostupný přírůstek zátěže.
          </p>
        )}
        {review.suggestions.map(
          ({ workout, exercise, weight, unit, target }) => (
            <article
              className="personal-slot"
              key={workout.id + ":" + exercise.id}
            >
              <h3>{exercise.name}</h3>
              <p>
                Cíl {target} opakování splněn ve všech sériích s rezervou
                alespoň 2. Nová cílová zátěž je {weight.toLocaleString("cs-CZ")}{" "}
                {loadLabels[unit]}.
              </p>
              <button
                className="text-button"
                onClick={() =>
                  void write((current) => {
                    const valid = weeklyProgress(
                      current,
                      date,
                    ).suggestions.some(
                      (item) =>
                        item.workout.id === workout.id &&
                        item.exercise.id === exercise.id &&
                        item.weight === weight &&
                        item.unit === unit,
                    );
                    return valid
                      ? changeTrainingTarget(
                          current,
                          workout,
                          exercise,
                          weight,
                          unit,
                        )
                      : current;
                  }).then((saved) =>
                    setMessage(
                      saved ? "Plán byl upraven." : "Údaje se mezitím změnily.",
                    ),
                  )
                }
              >
                Použít v plánu
              </button>
            </article>
          ),
        )}
        {Boolean(data.planRevisions?.length) && (
          <button
            className="secondary"
            onClick={() =>
              void write(undoTrainingTarget).then((saved) =>
                setMessage(
                  saved
                    ? "Poslední úprava byla vrácena."
                    : "Plán byl mezitím ručně upraven.",
                ),
              )
            }
          >
            Vrátit poslední úpravu
          </button>
        )}
        <label className="check-label">
          <input
            type="checkbox"
            checked={data.coachAuto ?? false}
            onChange={(event) => {
              const enabled = event.target.checked;
              void write((current) => ({ ...current, coachAuto: enabled }));
            }}
          />{" "}
          Použít ověřený přírůstek automaticky
        </label>
        <p className="muted">
          Až jednou týdně při otevřeném Fitku. Pouze při přírůstku do 10 % a
          příznivém denním stavu.
        </p>
      </div>
      <div className="panel">
        <h2>Souhrn místní AI</h2>
        <p className="muted">
          Podporovaný prohlížeč zpracuje souhrnné počty v zařízení. První
          použití může stáhnout jazykový model.
        </p>
        <button
          className="secondary"
          disabled={generating}
          onClick={async () => {
            const model = localModel();
            setGenerating(true);
            setMessage("");
            try {
              if (!model || (await model.availability()) === "unavailable") {
                setMessage(
                  "Tento prohlížeč místní AI nenabízí. Týdenní vyhodnocení je dostupné výše.",
                );
                return;
              }
              const text = await summarizeWeek(model, metrics);
              setSummary({ key: metrics, text });
            } catch {
              setMessage("Místní AI se nepodařilo spustit.");
            } finally {
              setGenerating(false);
            }
          }}
        >
          {generating ? "Připravuji souhrn…" : "Vytvořit souhrn"}
        </button>
        {summary?.key === metrics && <p>{summary.text}</p>}
      </div>
      {message && <p role="status">{message}</p>}
    </section>
  );
}
