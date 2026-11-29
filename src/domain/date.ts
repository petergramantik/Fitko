export const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};
export const uid = () => crypto.randomUUID();
export const fmt = (d: string) =>
  new Date(d + "T12:00:00").toLocaleDateString("cs-CZ");
