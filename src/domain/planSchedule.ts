import type {Workout,TimedPlan} from "./data.ts";
// Original built-in A/B plans predate the optional regular and slot fields.
// Explicit user selection overrides every default, including these legacy IDs.
export function isRegularPlan(p:Workout|TimedPlan):boolean{
 return p.regular??("exercises" in p?!!p.slot||p.id==="A"||p.id==="B":p.category==="table-tennis"||p.category==="footwork");
}
