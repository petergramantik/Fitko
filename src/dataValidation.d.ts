export type DataShape = { workouts: any[]; sessions: any[]; measurements: any[]; events: any[]; health: any[]; nutrition: any[] };
export function validateData(value: unknown, initial: DataShape): DataShape;
export function validDate(value: unknown): value is string;
