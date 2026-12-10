import type { Occurrence } from "../domain/calendar";
export function TrainingIcon({kind, size=34}: {kind: Occurrence["kind"] | "footwork"; size?:number}) {
  return <svg width={size} height={size} viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {kind==="strength" ? <><path d="M5 24h38M12 14v20M17 10v28M31 10v28M36 14v20"/><rect x="7" y="16" width="5" height="16" rx="2"/><rect x="36" y="16" width="5" height="16" rx="2"/></> :
    kind==="table-tennis" || kind==="match" ? <><ellipse cx="20" cy="18" rx="13" ry="15" transform="rotate(-38 20 18)" fill="currentColor" fillOpacity=".22"/><path d="M12 28l21-17M27 29l11 12 5-5-12-11"/><circle cx="40" cy="8" r="4" fill="currentColor"/></> :
    kind==="footwork" ? <><ellipse cx="14" cy="15" rx="6" ry="10" transform="rotate(-25 14 15)"/><ellipse cx="33" cy="32" rx="6" ry="10" transform="rotate(-25 33 32)"/><path d="M25 5h14l-5 5M9 39h14l-5-5"/></> :
    kind==="hiit" ? <><path d="M16 19v-5a8 8 0 0 1 16 0v5"/><path d="M18 18h12a12 12 0 1 1-12 0Z"/><path d="M24 24l-4 7h7l-4 7"/></> :
    kind==="mobility" ? <><circle cx="24" cy="8" r="4"/><path d="M8 17l16 5 16-5M24 13v13l-12 15M24 26l12 15"/></> :
    kind==="football" ? <><circle cx="24" cy="24" r="18"/><path d="m24 15 9 6-4 10H19l-4-10Z M24 15V6M33 21l8-5M29 31l6 8M19 31l-6 8M15 21l-8-5"/></> :
    kind==="dive" ? <><rect x="14" y="9" width="20" height="30" rx="7"/><path d="M20 9V5h8v4M14 18H8v14h6M34 18h6v14h-6"/></> : <path d="M5 24h10l5-12 8 24 5-12h10"/>}
  </svg>;
}
