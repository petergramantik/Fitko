export const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};
export const uid = () => crypto.randomUUID();
export const fmt = (d: string) =>
  new Date(d + "T12:00:00").toLocaleDateString("cs-CZ");

const dayMs = 86_400_000;

export function dayNumber(date: string) {
  return Date.parse(date + "T00:00:00Z") / dayMs;
}

export function dateFromDay(day: number) {
  return new Date(day * dayMs).toISOString().slice(0, 10);
}

export function addDays(date: string, days: number) {
  return dateFromDay(dayNumber(date) + days);
}
