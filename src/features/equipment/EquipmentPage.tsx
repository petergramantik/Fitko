import {AppSelectField,useAppConfirm} from "../../components/AppDialog";
import { useState } from "react";
import { Plus } from "lucide-react";
import type { Data, Equipment } from "../../domain/data";
import { uid } from "../../domain/date";
import { equipmentKinds } from "../../domain/equipment";

export function EquipmentPage({
  data,
  write,
}: {
  data: Data;
  write: (update: (data: Data) => Data) => Promise<boolean>;
}) {
 const confirmAction=useAppConfirm();
  const [editing, setEditing] = useState<Equipment>();
  const [error, setError] = useState("");
  return (
    <section className="page-section">
      <h1>Vybavení posilovny</h1>
      <button
        className="primary"
        onClick={() => {
          setError("");
          setEditing({ id: uid(), name: "", count: 1 });
        }}
      >
        <Plus size={17} /> Přidat náčiní
      </button>
      {editing && (
        <form
          className="panel"
          onSubmit={async (event) => {
            event.preventDefault();
            const item = { ...editing, name: editing.name.trim() };
            const roller =
              item.kind === "glute-roller" ||
              item.name.toLocaleLowerCase("cs-CZ").includes("glute ham roller");
            if (!roller) item.handSupport = undefined;
            if (
              !item.name ||
              !Number.isSafeInteger(item.count) ||
              item.count < 1 ||
              (item.kg !== undefined &&
                (!Number.isFinite(item.kg) || item.kg <= 0))
            ) {
              setError(
                "Vyplň název, kladný počet kusů a případně kladnou hmotnost.",
              );
              return;
            }
            const original = data.equipment?.find(
              (known) => known.id === item.id,
            );
            const saved = await write((current) => {
              const items = current.equipment ?? [];
              if (items.find((known) => known.id === item.id) !== original)
                return current;
              return {
                ...current,
                equipment: original
                  ? items.map((known) => (known.id === item.id ? item : known))
                  : [...items, item],
              };
            });
            if (saved) setEditing(undefined);
            else setError("Změnu se nepodařilo uložit. Otevři položku znovu.");
          }}
        >
          <div className="form-grid">
            <label>
              Název
              <input
                required
                value={editing.name}
                onChange={(event) =>
                  setEditing({ ...editing, name: event.target.value })
                }
              />
            </label>
            <label>
              Počet kusů
              <input
                required
                type="number"
                min="1"
                value={editing.count || ""}
                onChange={(event) =>
                  setEditing({ ...editing, count: Number(event.target.value) })
                }
              />
            </label>
            <label>
              Typ
              <AppSelectField
                value={editing.kind ?? ""}
                onChange={(event) =>
                  setEditing({
                    ...editing,
                    kind: (event.target.value ||
                      undefined) as Equipment["kind"],
                  })
                }
              >
                <option value="">Jiné náčiní</option>
                {Object.entries(equipmentKinds).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </AppSelectField>
            </label>
            <label>
              Hmotnost kusu v kg
              <input
                type="number"
                min="0.001"
                step="any"
                value={editing.kg ?? ""}
                onChange={(event) =>
                  setEditing({
                    ...editing,
                    kg: event.target.value
                      ? Number(event.target.value)
                      : undefined,
                  })
                }
              />
            </label>
          </div>
          {(editing.kind === "glute-roller" ||
            editing.name
              .toLocaleLowerCase("cs-CZ")
              .includes("glute ham roller")) && (
            <label className="check-label">
              <input
                type="checkbox"
                checked={editing.handSupport ?? false}
                onChange={(event) =>
                  setEditing({ ...editing, handSupport: event.target.checked })
                }
              />
              Výrobce tohoto rolleru povoluje oporu rukou
            </label>
          )}
          <div className="workout-actions">
            <button className="primary" type="submit">
              Uložit náčiní
            </button>
            <button
              className="text-button"
              type="button"
              onClick={() => {
                setEditing(undefined);
                setError("");
              }}
            >
              Zrušit úpravu
            </button>
          </div>
        </form>
      )}
      {error && <p role="alert">{error}</p>}
      {!data.equipment?.length && (
        <p className="muted">
          Přidej první položku nebo načti osobní nastavení v Nastavení a
          zálohách.
        </p>
      )}
      {data.equipment?.map((item) => (
        <article className="history-card" key={item.id}>
          <div>
            <b>{item.name}</b>
            <small>
              {item.count} ks
              {item.kg !== undefined &&
                " · " + item.kg.toLocaleString("cs-CZ") + " kg / ks"}
            </small>
          </div>
          <div className="calendar-actions">
            <button
              className="text-button"
              onClick={() => {
                setEditing(item);
                setError("");
              }}
            >
              Upravit
            </button>
            <button
              className="text-button"
              onClick={async () => {
                if (await confirmAction("Odebrat položku „" + item.name + "“?",{accept:"Odebrat"}))
                  void write((current) =>
                    current.equipment?.includes(item)
                      ? {
                          ...current,
                          equipment: current.equipment.filter(
                            (known) => known !== item,
                          ),
                        }
                      : current,
                  ).then((saved) => {
                    if (saved)
                      setEditing((active) =>
                        active?.id === item.id ? undefined : active,
                      );
                  });
              }}
            >
              Odebrat
            </button>
          </div>
        </article>
      ))}
    </section>
  );
}
