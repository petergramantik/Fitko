import {
  createContext,
  useContext,
  useId,
  useRef,
  useState,
  type Dispatch,
  type ReactNode,
  type SetStateAction,
} from "react";
import { ArrowLeftRight } from "lucide-react";
import { ExerciseGuide } from "../../components/ExerciseGuide";
import { getExercise } from "../../data/exercises";
import type { TimedExerciseReference } from "../../domain/data";

type Props = {
  title: string;
  detail: string;
  guideId?: string;
  originalExercise?: TimedExerciseReference;
  alternatives: string[];
  onSelect: (id: string) => Promise<boolean>;
  children?: ReactNode;
};

type Disclosure = { guide?: string; alternatives?: string };
const PlanDisclosure = createContext<
  [Disclosure, Dispatch<SetStateAction<Disclosure>>] | null
>(null);

export function PlanExerciseAccordion({ children }: { children: ReactNode }) {
  const disclosure = useState<Disclosure>({});
  return (
    <PlanDisclosure.Provider value={disclosure}>
      {children}
    </PlanDisclosure.Provider>
  );
}

export function PlanExerciseRow({
  title,
  detail,
  guideId,
  originalExercise,
  alternatives,
  onSelect,
  children,
}: Props) {
  const panelId = useId();
  const guidePanelId = useId();
  const row = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const accordion = useContext(PlanDisclosure);
  if (!accordion) throw Error("PlanExerciseRow requires PlanExerciseAccordion");
  const [disclosure, setDisclosure] = accordion;
  const open = disclosure.alternatives === panelId;
  const guideOpen = disclosure.guide === guidePanelId;
  const [pending, setPending] = useState(false);
  const [failed, setFailed] = useState(false);
  const close = () =>
    setDisclosure((previous) =>
      previous.alternatives === panelId
        ? { ...previous, alternatives: undefined }
        : previous,
    );
  const toggleGuide = (title: HTMLButtonElement) => {
    setDisclosure(previous => ({
      guide: previous.guide === guidePanelId ? undefined : guidePanelId,
      alternatives: previous.alternatives === panelId ? panelId : undefined,
    }));
    requestAnimationFrame(() => { if (title.isConnected) title.scrollIntoView({ block: "nearest" }); });
  };
  return (
    <div
      ref={row}
      className="plan-exercise"
      data-guide-open={guideOpen}
      onKeyDown={(event) => {
        if (event.key === "Escape" && open && !pending) {
          event.stopPropagation();
          close();
          trigger.current?.focus();
        }
      }}
    >
      <div className="plan-exercise-head">
        <button
          type="button"
          className="plan-exercise-name"
          aria-expanded={guideOpen}
          aria-controls={guidePanelId}
          onClick={(event) => toggleGuide(event.currentTarget)}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault();
              event.stopPropagation();
              if (!event.repeat) toggleGuide(event.currentTarget);
            }
          }}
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
            setDisclosure((previous) => ({
              ...previous,
              alternatives:
                previous.alternatives === panelId ? undefined : panelId,
            }));
            const exerciseRow = row.current;
            if (
              !open &&
              exerciseRow &&
              exerciseRow.getBoundingClientRect().top < 0
            ) {
              requestAnimationFrame(() =>
                exerciseRow.scrollIntoView({ block: "start" }),
              );
            }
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
                const original =
                  id === originalExercise?.exerciseId
                    ? originalExercise
                    : undefined;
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
                            close();
                            if (open)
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
                        <b>{original?.title ?? exercise.name}</b>
                        <small>
                          {original && "Původní cvik · "}
                          {exercise.equipment}
                        </small>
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
