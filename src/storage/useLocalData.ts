import { useEffect, useRef, useState } from "react";
import { emptyNativeInstallation as initial } from "./nativeLocalBootstrap";
import { validateData } from "../dataValidation.js";
import type { Data } from "../domain/data";

const key = "fitko-data-v1";
const recoveryKey = key + "-before-import";

type LocalState = {
  data: Data;
  raw: string | null;
  issue?: string;
};
type Update = (data: Data) => Data;

function read(): LocalState {
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(key);
    const data =
      raw === null ? initial : validateData(JSON.parse(raw), initial);
    if(data.planFormat!==3)throw Error("Local document is not current");
    return {data,raw};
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
        event.key === key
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
      if (latest.issue && !replacement) return false;
      const updated = update(latest.data);
      if (!replacement && updated === latest.data) return false;
      if(updated.planFormat!==3)throw Error("Nelze obnovit neověřený formát místních plánů.");
      const data = validateData({...updated,schemaVersion:1},initial);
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
      publish({data,raw});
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
    // Compare the exact source of the rendered snapshot, not its normalized JSON representation.
    matchesPersisted: (raw: string | null) => !state.issue && raw === state.raw && current.current === state,
    issue: writeError || state.issue,
    raw: state.issue ? state.raw : null,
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
