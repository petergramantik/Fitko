import { useState } from "react";
import {LocalCoach} from "./LocalCoach";
import type { Data } from "../../domain/data";
import { fmt } from "../../domain/date";
import { loadLabels } from "../../domain/training";
import {
  changeTrainingTarget,
  undoTrainingTarget,
  weeklyProgress,
} from "../../engine/weekly";
import { localModel, summarizeWeek } from "./localModel";
import { WeekSchedule } from "./WeekSchedule";

export function CoachPage({
  data,
  date,
  write,
  start,
}: {
  data: Data;
  date: string;
  start: (id: string) => void;
  write: (update: (data: Data) => Data) => Promise<boolean>;
}) {
  return data.planFormat===2?<LocalCoach data={data} date={date}/>:<PreviousCoach data={data} date={date} write={write} start={start}/>;
}
function PreviousCoach({data,date,write,start}:{data:Data;date:string;write:(update:(data:Data)=>Data)=>Promise<boolean>;start:(id:string)=>void}){
  const [message, setMessage] = useState("");
  const [summary, setSummary] = useState<{ key: string; text: string }>();
  const [generating, setGenerating] = useState(false);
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
      <WeekSchedule
        data={data}
        date={date}
        write={write}
        message={setMessage}
        start={start}
      />
      <div className="panel">
        <h2>Posledních 7 dní</h2>
        <p>
          {fmt(review.start)} až {fmt(date)} · {review.sessions.length} silové
          tréninky · {review.checkins.length} záznamů regenerace
        </p>
        {review.caution && (
          <p className="guide-focus">
            Dnes je zaznamenaná nemoc, bolest nebo omezení. Zvyšování zátěže
            odlož.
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
