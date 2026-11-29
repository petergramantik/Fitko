import { ExerciseGuide } from "../../components/ExerciseGuide";
import { exerciseDatabase } from "../../data/exercises";

export function ExerciseLibrary() {
  return (
    <section className="page-section">
      <h1>Knihovna cviků</h1>
      <div className="panel">
        {Object.entries(exerciseDatabase).map(([id, exercise]) => (
          <details key={id} className="exercise-guide">
            <summary>
              <span>{exercise.name}</span>
            </summary>
            <ExerciseGuide exerciseId={id} />
          </details>
        ))}
      </div>
    </section>
  );
}
