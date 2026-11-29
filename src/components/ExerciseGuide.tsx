import { getExercise } from "../data/exercises";

const phaseLabels = ["Výchozí pozice", "Pohyb", "Návrat nebo dokončení"];

export function ExerciseGuide({ exerciseId }: { exerciseId?: string }) {
  const exercise = getExercise(exerciseId);
  const technique = exercise?.technique;
  if (!exercise || !technique)
    return (
      <p className="guide-focus">
        Pro technický návod vyber konkrétní variantu z katalogu.
      </p>
    );
  return (
    <div className="guide-body">
      <p>
        <b>Vybavení</b>
        {exercise.equipment}
      </p>
      <p>
        <b>Zapojené svaly</b>
        {exercise.muscles}
      </p>
      <p>
        <b>Nastavení</b>
        {technique.setup}
      </p>
      <ol className="technique-phases">
        {technique.phases.map((phase, index) => (
          <li key={phase}>
            <b>{phaseLabels[index]}</b>
            {phase}
          </li>
        ))}
      </ol>
      <p>
        <b>Dýchání</b>
        {technique.breathing}
      </p>
      <p>
        <b>Časté chyby</b>
        {technique.errors}
      </p>
      <p className="guide-focus">
        <b>Bezpečnost</b>
        {technique.safety}
      </p>
    </div>
  );
}
