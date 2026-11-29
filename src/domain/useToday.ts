import { useEffect, useState } from "react";
import { today } from "./date";

export function useToday() {
  const [date, setDate] = useState(today);
  useEffect(() => {
    let timer = 0;
    const refresh = () => {
      window.clearTimeout(timer);
      setDate(today());
      const tomorrow = new Date();
      tomorrow.setHours(24, 0, 0, 0);
      timer = window.setTimeout(
        refresh,
        Math.max(10, tomorrow.getTime() - Date.now() + 10),
      );
    };
    refresh();
    document.addEventListener("visibilitychange", refresh);
    window.addEventListener("focus", refresh);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", refresh);
      window.removeEventListener("focus", refresh);
    };
  }, []);
  return date;
}
