import { useState } from "react";
import { ExerciseGuide } from "../../components/ExerciseGuide";
import { exerciseDatabase } from "../../data/exercises";

function searchText(value: string) {
  return value
    .toLocaleLowerCase("cs")
    .normalize("NFD")
    .replace(/\p{Mark}/gu, "");
}

export function ExerciseLibrary() {
  const [query, setQuery] = useState("");
  const terms = searchText(query.trim()).split(/\s+/);
  const exercises = Object.entries(exerciseDatabase).filter(([, exercise]) => {
    const searchable = searchText(
      [exercise.name, exercise.equipment, ...(exercise.aliases ?? [])].join(
        " ",
      ),
    );
    return terms.every((term) => searchable.includes(term));
  });

  return (
    <section className="page-section">
      <h1>Knihovna cviků</h1>
      <div className="panel">
        <label className="stack-label technique-search">
          Vyhledat cvik
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </label>
        {exercises.length === 0 && (
          <p role="status" className="muted">
            Žádný cvik neodpovídá vyhledávání.
          </p>
        )}
        {exercises.map(([id, exercise]) => (
          <details key={id} className="exercise-guide library-exercise">
            <summary
              onClick={(event) => {
                const title = event.currentTarget;
                if (title.parentElement?.hasAttribute("open")) {
                  requestAnimationFrame(() =>
                    title.scrollIntoView({ block: "nearest" }),
                  );
                }
              }}
            >
              <span>{exercise.name}</span>
            </summary>
            <ExerciseGuide exerciseId={id} />
          </details>
        ))}
      </div>
    </section>
  );
}
