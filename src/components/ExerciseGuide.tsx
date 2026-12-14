import { ArrowUpRight, Check } from "lucide-react";
import { getExercise } from "../data/exercises";
import {pendingGraphicReason,expertConsultationRecommended,expertConsultationNote} from "../domain/fitkoImagePolicy";

const images = import.meta.glob<string>("../assets/exercises/*.webp", {
  eager: true,
  import: "default",
  query: "?url",
});

const imageUrl = (asset: string) => images[`../assets/exercises/${asset}.webp`];

export function ExerciseGuide({ exerciseId }: { exerciseId?: string }) {
  const exercise = getExercise(exerciseId);
  if (!exercise)
    return (
      <p className="guide-focus">Pro technický návod přiřaď cvik z katalogu.</p>
    );

  const technique = exercise.technique;
  if (!technique)
    return (
      <div className="guide-body">
        <p>{exercise.variantPrompt}</p>
        {exercise.alternatives.map((id) => (
          <details key={id} className="exercise-guide technique-variant">
            <summary>
              <span>{getExercise(id)?.name}</span>
            </summary>
            <ExerciseGuide exerciseId={id} />
          </details>
        ))}
      </div>
    );

  const originalDiagram = exercise.phaseIllustrations;
  const pending = originalDiagram && pendingGraphicReason(originalDiagram.asset);
  const diagram = pending ? undefined : originalDiagram;
  return (
    <div className="guide-body">
      <dl className="technique-facts">
        <div>
          <dt>Vybavení</dt>
          <dd>{exercise.equipment}</dd>
        </div>
        <div>
          <dt>Zapojené svaly</dt>
          <dd>{exercise.muscles}</dd>
        </div>
      </dl>
      <p>
        <b>Nastavení</b>
        {technique.setup}
      </p>
      {diagram && <p className="technique-diagram-note">{diagram.note}</p>}
      {pending && <p className="technique-diagram-note">Ilustrace se dočasně nezobrazuje: {pending} Textový návod je zachován.</p>}
      {expertConsultationRecommended(exerciseId) && <p className="guide-focus">{expertConsultationNote}</p>}
      <ol className="technique-phases" aria-label="Fáze pohybu">
        {technique.phases.map(([phase, instruction], index) => {
          const picture = diagram?.frames[index];
          const crop = picture?.crop;
          return (
            <li key={phase}>
              <b>{phase}</b>
              {instruction}
              {diagram && picture && crop && (
                <a
                  className="technique-frame"
                  href={imageUrl(diagram.asset)}
                  target="_blank"
                  rel="noreferrer"
                  aria-label={"Zvětšit fázi · " + phase}
                  style={{
                    aspectRatio: `${crop[2]} / ${crop[3]}`,
                    maxWidth: crop[2] < crop[3] ? "240px" : undefined,
                  }}
                >
                  <img
                    src={imageUrl(diagram.asset)}
                    alt={picture.alt}
                    loading="lazy"
                    width={diagram.width}
                    height={diagram.height}
                    style={{
                      width: (100 * diagram.width) / crop[2] + "%",
                      left: (-100 * crop[0]) / crop[2] + "%",
                      top: (-100 * crop[1]) / crop[3] + "%",
                    }}
                  />
                </a>
              )}
            </li>
          );
        })}
      </ol>
      <p>
        <b>Dýchání</b>
        {technique.breathing}
      </p>
      <div className="technique-check">
        <Check size={18} aria-hidden="true" />
        <p>
          <b>Jak poznáš správné provedení</b>
          {technique.check}
        </p>
      </div>
      <section
        className="technique-corrections"
        aria-label="Časté chyby a opravy"
      >
        <b>Časté chyby a opravy</b>
        <dl>
          {technique.errors.map(([mistake, correction]) => (
            <div key={mistake}>
              <dt>{mistake}</dt>
              <dd>{correction}</dd>
            </div>
          ))}
        </dl>
      </section>
      {exercise.illustrations?.map((illustration) => (
        <figure className="technique-error" key={illustration.asset}>
          <figcaption>
            <b>{illustration.label}</b>
          </figcaption>
          <a
            href={imageUrl(illustration.asset)}
            target="_blank"
            rel="noreferrer"
            aria-label={"Zvětšit ilustraci · " + illustration.label}
          >
            <img
              src={imageUrl(illustration.asset)}
              alt={illustration.alt}
              loading="lazy"
              width="1448"
              height="1086"
            />
          </a>
        </figure>
      ))}
      <p className="guide-focus">
        <b>Bezpečnost</b>
        {technique.safety}
      </p>
      <div className="technique-sources">
        <b>Podklady k technice</b>
        <ul>
          {technique.sources.map((source) => (
            <li key={source.url}>
              <a href={source.url} target="_blank" rel="noreferrer">
                {source.label}
                <ArrowUpRight size={16} aria-hidden="true" />
              </a>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
