import { useId, useRef, useState, type ReactNode } from "react";
import { ArrowLeftRight } from "lucide-react";
import { ExerciseGuide } from "../../components/ExerciseGuide";
import { getExercise } from "../../data/exercises";

type Props = {
  title: string;
  detail: string;
  guideId?: string;
  alternatives: string[];
  onSelect: (id: string) => Promise<boolean>;
  children?: ReactNode;
};

export function PlanExerciseRow({
  title,
  detail,
  guideId,
  alternatives,
  onSelect,
  children,
}: Props) {
  const panelId = useId();
  const guidePanelId = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const [failed, setFailed] = useState(false);
  const close = () => {
    setOpen(false);
    trigger.current?.focus();
  };
  return (
    <div
      className="plan-exercise"
      data-guide-open={guideOpen}
      onKeyDown={(event) => {
        if (event.key === "Escape" && open && !pending) {
          event.stopPropagation();
          close();
        }
      }}
    >
      <div className="plan-exercise-head">
        <button
          type="button"
          className="plan-exercise-name"
          aria-expanded={guideOpen}
          aria-controls={guidePanelId}
          onClick={() => setGuideOpen(!guideOpen)}
        >
          <span>{title}</span>
          <small>{detail}</small>
        </button>
        <button
          type="button"
          ref={trigger}
          className="icon-button plan-exercise-swap"
          aria-label={"Vyměnit cvik " + title}
          aria-expanded={open}
          aria-controls={panelId}
          disabled={pending}
          onClick={() => {
            setFailed(false);
            setOpen(!open);
          }}
        >
          <ArrowLeftRight size={19} aria-hidden="true" />
        </button>
      </div>
      <section
        className="plan-alternatives"
        id={panelId}
        hidden={!open}
        aria-label={"Alternativy pro " + title}
      >
        {!alternatives.length ? (
          <p className="muted">Pro tento cvik teď nejsou vhodné alternativy.</p>
        ) : (
          <>
            <p>{guideId ? "Vyber náhradu" : "Vyber cvik z knihovny"}</p>
            <div className="plan-alternative-options">
              {alternatives.map((id) => {
                const exercise = getExercise(id);
                return (
                  exercise && (
                    <button
                      key={id}
                      type="button"
                      className="choice"
                      disabled={pending}
                      onClick={async () => {
                        setPending(true);
                        setFailed(false);
                        try {
                          if (await onSelect(id)) {
                            setOpen(false);
                            requestAnimationFrame(() =>
                              trigger.current?.focus(),
                            );
                          } else setFailed(true);
                        } catch {
                          setFailed(true);
                        } finally {
                          setPending(false);
                        }
                      }}
                    >
                      <span>
                        <b>{exercise.name}</b>
                        <small>{exercise.equipment}</small>
                      </span>
                    </button>
                  )
                );
              })}
            </div>
          </>
        )}
        {failed && <p role="alert">Změnu se nepodařilo uložit.</p>}
      </section>
      <div
        className="plan-exercise-content"
        id={guidePanelId}
        hidden={!guideOpen}
      >
        {children}
        <ExerciseGuide exerciseId={guideId} />
      </div>
    </div>
  );
}
