import { useEffect, useRef, useState } from "react";
import { initial } from "../data/initial";
import { migrateLegacyDraft, validateData } from "../dataValidation.js";
import type { Data } from "../domain/data";
import { today } from "../domain/date";

const key = "fitko-data-v1";
const legacyDraftKey = key + "-draft";
const recoveryKey = key + "-before-import";

type LocalState = {
  data: Data;
  raw: string | null;
  issue?: string;
  legacyDraftRaw?: string;
};
type Update = (data: Data) => Data;

function read(): LocalState {
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(key);
    const data =
      raw === null ? initial : validateData(JSON.parse(raw), initial);
    const legacyDraftRaw = localStorage.getItem(legacyDraftKey);
    if (legacyDraftRaw === null) return { data, raw };
    try {
      const draft = migrateLegacyDraft(
        JSON.parse(legacyDraftRaw),
        data.workouts,
        today(),
      );
      return {
        data: data.draft === undefined ? { ...data, draft } : data,
        raw,
      };
    } catch {
      return {
        data,
        raw,
        legacyDraftRaw,
        issue:
          "Starší rozepsaný trénink nelze přiřadit k plánu. Jeho původní soubor můžeš stáhnout v Nastavení.",
      };
    }
  } catch {
    return {
      data: initial,
      raw,
      issue:
        "Místní data se nepodařilo načíst. Můžeš stáhnout původní soubor nebo obnovit zálohu v Nastavení.",
    };
  }
}

function withWriteLock<T>(work: () => T): Promise<T> {
  if (navigator.locks) return navigator.locks.request(key, work);
  return Promise.resolve().then(work);
}

export function useLocalData() {
  const [state, setState] = useState(read);
  const current = useRef(state);
  const [writeError, setWriteError] = useState("");
  const [recoveryAvailable, setRecoveryAvailable] = useState(() => {
    try {
      return localStorage.getItem(recoveryKey) !== null;
    } catch {
      return false;
    }
  });

  const publish = (next: LocalState) => {
    current.current = next;
    setState(next);
  };

  useEffect(() => {
    const refresh = (event: StorageEvent) => {
      if (event.storageArea !== localStorage) return;
      if (
        event.key === null ||
        event.key === key ||
        event.key === legacyDraftKey
      )
        publish(read());
      if (event.key === null || event.key === recoveryKey) {
        setRecoveryAvailable(localStorage.getItem(recoveryKey) !== null);
      }
    };
    window.addEventListener("storage", refresh);
    return () => window.removeEventListener("storage", refresh);
  }, []);

  const write = (update: Update, replacement = false): Promise<boolean> => {
    const expected = current.current;
    return withWriteLock(() => {
      const latest = current.current;
      if (
        (replacement && expected !== latest) ||
        localStorage.getItem(key) !== latest.raw
      ) {
        publish(read());
        setWriteError(
          "Data se mezitím změnila v jiné kartě. Zkontroluj načtené změny a akci zopakuj.",
        );
        return false;
      }
      if (latest.issue && !latest.legacyDraftRaw && !replacement) return false;
      const updated = update(latest.data);
      if (!replacement && updated === latest.data) return false;
      if(latest.data.planFormat===2&&updated.planFormat!==2)throw Error("Nelze obnovit neověřený formát místních plánů.");
      const data = latest.data.planFormat===2?validateData({...updated,schemaVersion:1},initial):{ ...updated, schemaVersion: 1 as const };
      if (data.draft === undefined) data.draft = null;
      const raw = JSON.stringify(data);
      const previousRecovery = replacement
        ? localStorage.getItem(recoveryKey)
        : null;
      if (replacement) {
        const previous = latest.issue
          ? (latest.raw ?? JSON.stringify(latest.data))
          : JSON.stringify(latest.data);
        localStorage.setItem(recoveryKey, previous);
        setRecoveryAvailable(true);
      }
      try {
        localStorage.setItem(key, raw);
      } catch (error) {
        if (replacement) {
          try {
            if (previousRecovery === null) localStorage.removeItem(recoveryKey);
            else localStorage.setItem(recoveryKey, previousRecovery);
            setRecoveryAvailable(previousRecovery !== null);
          } catch {
            // The recovery copy written before replacement is still available.
          }
        }
        throw error;
      }
      try {
        if (!latest.legacyDraftRaw) localStorage.removeItem(legacyDraftKey);
      } catch {
        // The embedded draft takes precedence over the legacy key.
      }
      publish({
        data,
        raw,
        ...(latest.legacyDraftRaw && {
          legacyDraftRaw: latest.legacyDraftRaw,
          issue: latest.issue,
        }),
      });
      setWriteError("");
      return true;
    }).catch(() => {
      setWriteError(
        "Změnu se nepodařilo uložit. Zkontroluj dostupnost místa a úložiště prohlížeče.",
      );
      return false;
    });
  };

  return {
    data: state.data,
    issue: writeError || state.issue,
    raw: state.issue && !state.legacyDraftRaw ? state.raw : null,
    legacyDraftRaw: state.legacyDraftRaw,
    recoveryAvailable,
    getRecovery: () => localStorage.getItem(recoveryKey),
    write,
  };
}

export function downloadBackup(
  raw: string,
  filename: string,
  type = "application/json",
) {
  const link = document.createElement("a");
  const url = URL.createObjectURL(new Blob([raw], { type }));
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
