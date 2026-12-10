import {
  Activity,
  CalendarDays,
  ChartNoAxesCombined,
  Dumbbell,
  Ellipsis,
  HeartPulse,
  Settings,
  Utensils,
  ChevronRight,
  BookOpen,
  Boxes,
  ClipboardList,
} from "lucide-react";

const primary = [
  { id: "today", label: "Dnes", Icon: Activity },
  { id: "plan", label: "Trénink", Icon: Dumbbell },
  { id: "calendar", label: "Kalendář", Icon: CalendarDays },
  { id: "history", label: "Progres", Icon: ChartNoAxesCombined },
  { id: "more", label: "Více", Icon: Ellipsis },
] as const;

const secondary = [
  { id: "health", label: "Zdraví", Icon: HeartPulse },
  { id: "nutrition", label: "Výživa", Icon: Utensils },
  { id: "library", label: "Knihovna cviků", Icon: BookOpen },
  { id: "equipment", label: "Vybavení posilovny", Icon: Boxes },
  { id: "coach", label: "Trenér", Icon: ClipboardList },
  { id: "settings", label: "Nastavení a zálohy", Icon: Settings },
] as const;

export type Tab =
  | (typeof primary | typeof secondary)[number]["id"]
  | "workout"
  | "timed"
  | "activity";
type NavigationProps = { tab: Tab; navigate: (tab: Tab) => void };

export function Navigation({ tab, navigate }: NavigationProps) {
  const active = secondary.some((item) => item.id === tab)
    ? "more"
    : tab === "workout" || tab === "timed"
      ? "plan"
      : tab === "activity" ? "today" : tab;
  return (
    <nav className="bottom-nav" aria-label="Hlavní navigace">
      {primary.map(({ id, label, Icon }) => (
        <button
          key={id}
          className="nav-item"
          aria-current={active === id ? "page" : undefined}
          onClick={() => navigate(id)}
        >
          <Icon size={21} aria-hidden="true" />
          <span>{label}</span>
        </button>
      ))}
    </nav>
  );
}

export function More({ navigate }: Pick<NavigationProps, "navigate">) {
  return (
    <section className="page-section">
      <h1>Více</h1>
      {secondary.map(({ id, label, Icon }) => (
        <button
          key={id}
          className="choice more-choice"
          onClick={() => navigate(id)}
        >
          <Icon size={20} aria-hidden="true" />
          <span>{label}</span>
          <ChevronRight size={18} aria-hidden="true" />
        </button>
      ))}
    </section>
  );
}
