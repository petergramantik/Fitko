import type { Data } from "../domain/data";

export const initial: Data = {
  workouts: [
    {
      id: "A",
      name: "Trénink A · podle dodaného plánu",
      exercises: [
        { id: "A-1", name: "Low Row s jednoručkami", sets: 3, reps: "10 / 10" },
        { id: "A-2", name: "Shyby", sets: 3, reps: "6" },
        { id: "A-3", name: "Bench press", sets: 3, reps: "6–8" },
        { id: "A-4", name: "Rumunský mrtvý tah", sets: 3, reps: "10" },
        { id: "A-5", name: "Tlaky s jednoručkami", sets: 3, reps: "6–10" },
        { id: "A-6", name: "Hamstring glide", sets: 3, reps: "10–15" },
        { id: "A-7", name: "Roller", sets: 3, reps: "10" },
      ],
    },
    {
      id: "B",
      name: "Trénink B · podle dodaného plánu",
      exercises: [
        { id: "B-1", name: "Mrtvý tah", sets: 3, reps: "6–8 · 70 kg" },
        {
          id: "B-2",
          name: "Tlaky s jednoručkami",
          sets: 3,
          reps: "8–12 · 12,5 kg / ruka",
        },
        { id: "B-3", name: "Bench press", sets: 3, reps: "6–8 · 50 kg" },
        {
          id: "B-4",
          name: "Výpady s jednoručkami",
          sets: 3,
          reps: "10 / 10 · 15 kg / ruka",
        },
        { id: "B-5", name: "Dřep", sets: 3, reps: "8–12 · 70 kg" },
        {
          id: "B-6",
          name: "Stahování horní kladky",
          sets: 3,
          reps: "8–12 · 40 kg",
        },
        { id: "B-7", name: "Rotátory P + L", sets: 3, reps: "neuvedeno" },
        { id: "B-8", name: "OSA Row", sets: 3, reps: "8–12 · 50 kg" },
        {
          id: "B-9",
          name: "Rumunský mrtvý tah",
          sets: 3,
          reps: "10 · 20 kg / ruka",
        },
        {
          id: "B-10",
          name: "Roller / zvedání kolen ve visu",
          sets: 3,
          reps: "10 / 10–10",
        },
        {
          id: "B-11",
          name: "Tricepsové stlačování lana na kladce",
          sets: 3,
          reps: "neuvedeno",
        },
      ],
    },
  ],
  sessions: [],
  events: [],
  health: [],
  nutrition: [],
  measurements: [],
};
