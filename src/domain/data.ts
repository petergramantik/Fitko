import type { BodyValues } from "./bodyMetrics.ts";

export type Ex = {
  id: string;
  name: string;
  sets: number;
  reps: string;
  exerciseId?: string;
  plannedName?: string;
  availableLoads?: number[];
  availableLoadUnit?: MeasuredLoadUnit;
  targetWeight?: number;
  targetUnit?: MeasuredLoadUnit;
};
export type PlanMetadata = { regular?: boolean; group?: string; category?: "strength" | "mobility" | "hiit" | "table-tennis" | "footwork" };
export type Workout = PlanMetadata & {
  id: string;
  name: string;
  exercises: Ex[];
  slot?: "A" | "B";
  rampUp?: boolean;
  archived?: boolean;
  varied?: boolean;
};
export type BodyArea = "shoulder" | "back" | "lower" | "other";
export type MeasuredLoadUnit =
  | "total"
  | "per-hand"
  | "assistance"
  | "landmine-plates";
export type RepetitionUnit = "seconds" | "steps";
export type Equipment = {
  id: string;
  name: string;
  count: number;
  kind?:
    | "dumbbell"
    | "kettlebell"
    | "bar"
    | "plate"
    | "landmine"
    | "glute-roller"
    | "ab-wheel"
    | "cable-handle";
  handSupport?: boolean;
  kg?: number;
};
export type LoadUnit = MeasuredLoadUnit | "bodyweight" | "unmeasured";
export type SetLog = {
  weight: number;
  reps: number;
  repetitionUnit?: RepetitionUnit;
  loadUnit?: LoadUnit;
  rir?: number;
  confirmed?: boolean;
  weightEntered?: boolean;
  techniqueStable?: boolean;
};
export type Session = {
  id: string;
  workoutId: string;
  date: string;
  logs: Record<string, SetLog[]>;
  note: string;
  workoutSnapshot?: Workout;
  snapshotInferred?: boolean;
  durationMin?: number;
  rpe?: number;
  calendarOccurrence?: OccurrenceRef;
  timedActivity?: {
    kind: TimedKind;
    name?: string;
    steps?: TimedStep[];
    completedIntervals: number;
    totalIntervals: number;
  };
};
export type TimedKind = "mobility" | "hiit";
export type TimedExerciseReference = {
  exerciseId: string;
  title: string;
  instruction: string;
};
export type TimedStep = {
  title: string;
  instruction: string;
  seconds: number;
  phase: "warmup" | "work" | "rest" | "cooldown";
  round?: number;
  exerciseId?: string;
  originalExercise?: TimedExerciseReference | null;
};
export type TimedPlan = PlanMetadata & {
  id: string;
  name: string;
  kind: TimedKind;
  steps: TimedStep[];
  archived?: boolean;
};
export type TimedDraft = PlanMetadata & {
  id: string;
  date: string;
  kind: TimedKind;
  planId?: string;
  name?: string;
  steps: TimedStep[];
  stepIndex: number;
  remainingMs: number;
  activeSince?: number;
  elapsedMs: number;
  completedIntervals: number;
};
export type Measurement = {
  id: string;
  date: string;
  weight: number;
  fat: number;
  muscle: number;
  waist?: number;
  note: string;
};
export type CalendarEvent = {
  id: string;
  title: string;
  kind: "table-tennis" | "match" | "football" | "dive" | "strength" | "other";
  date: string;
  time?: string;
  workoutId?: string;
  portablePlan?: {packageId:string;variantId:string};
  openSetWorkoutId?:string;
  skipMatchDays?: boolean;
  durationMin: number;
  intensity: "low" | "moderate" | "high";
  recurrence: "none" | "weekly" | "biweekly";
  note: string;
  seasonal?: boolean;
  actualDates?: string[];
  endDate?: string;
  overrides?: Record<string, OccurrenceOverride>;
};
export type HealthStatus = {
  id: string;
  kind: "illness" | "injury" | "limitation";
  title: string;
  startDate: string;
  endDate?: string;
  active: boolean;
  details: string;
  area?: BodyArea;
};
export type NutritionDay = {
  id: string;
  date: string;
  intakeKcal?: number;
  expenditureKcal?: number;
  proteinG?: number;
  carbsG?: number;
  fatG?: number;
  source?: string;
  note: string;
};
export type DailyTrainingDismissal = {key:string;label:string;occurrenceIds:string[]};
export type DailyTrainingSelection = {date:string;dismissed:DailyTrainingDismissal[];manualIds:string[]};
export type Data = {
  workouts: Workout[];
  sessions: Session[];
  measurements: Measurement[];
  events: CalendarEvent[];
  health: HealthStatus[];
  nutrition: NutritionDay[];
  bodyEntries?: BodyEntry[];
  schemaVersion?: 1;
  planFormat?: 2 | 3;
  draft?: Draft | null;
  timedDraft?: TimedDraft | null;
  timedPlans?: TimedPlan[];
  checkins?: DailyCheckin[];
  equipment?: Equipment[];
  coachAuto?: boolean;
  dailyTraining?: DailyTrainingSelection[];
};
export type Draft = {
  id: string;
  date: string;
  workout: Workout;
  exerciseIndex?: number;
  restUntil?: number;
  skipped?: string[];
  setCounts?: Record<string, number>;
  durationMin?: number;
  startedAt?: number;
  elapsedMs?: number;
  rpe?: number;
  calendarOccurrence?: OccurrenceRef;
  logs: Record<string, SetLog[]>;
  note: string;
};

export type OccurrenceStatus =
  | "planned"
  | "confirmed"
  | "completed"
  | "cancelled";
export type OccurrenceRef = { eventId: string; originalDate: string };
export type OccurrenceOverride = {
  status: OccurrenceStatus;
  date?: string;
  time?: string;
  title?: string;
  durationMin?: number;
  intensity?: CalendarEvent["intensity"];
  actualDurationMin?: number;
  actualRpe?: number;
  actualIntensity?: CalendarEvent["intensity"];
};
export type DailyCheckin = {
  date: string;
  sleepHours?: number;
  fatigue?: number;
  pain?: "none" | "stable" | "worse";
  painArea?: BodyArea;
  illness?: boolean;
};

export type BodyEntry = {
  id: string;
  date: string;
  time?: string;
  weight?: number;
  fat?: number;
  muscle?: number;
  muscleUnit?: "kg" | "percent";
  waist?: number;
  water?: number;
  note: string;
  analysis?: {
    format: "image" | "csv" | "json";
    values: BodyValues;
    fingerprint?: string;
  };
};
