import { Download, Upload } from "lucide-react";
import { initial } from "../../data/initial";
import { validateData } from "../../dataValidation.js";
import type { Data } from "../../domain/data";
import { downloadBackup, type useLocalData } from "../../storage/useLocalData";

export function SettingsPage({
  storage,
  date,
  setToast,
}: {
  storage: ReturnType<typeof useLocalData>;
  date: string;
  setToast: (message: string) => void;
}) {
  const { data } = storage;
  const backup = () =>
    downloadBackup(
      JSON.stringify(data, null, 2),
      "fitko-zaloha-" + date + ".json",
    );
  const restore = async (
    readBackup: () => string | Promise<string | null> | null,
  ) => {
    let candidate: Data;
    try {
      const raw = await readBackup();
      if (raw === null) return;
      candidate = validateData(JSON.parse(raw), initial);
    } catch {
      setToast("Zálohu se nepodařilo přečíst nebo má neplatný formát.");
      return;
    }
    if (
      !confirm(
        "Nahradit aktuální data včetně rozpracovaného tréninku? Předchozí stav bude dostupný v Nastavení.",
      )
    )
      return;
    if (await storage.write(() => candidate, true))
      setToast("Záloha obnovena.");
  };
  return (
    <section className="page-section">
      <h1>Nastavení</h1>
      <div className="setting-row">
        <div>
          <strong>Ukládání</strong>
          <p>Lokálně v tomto prohlížeči a zařízení.</p>
        </div>
        <span className="status">
          {storage.issue ? "Vyžaduje pozornost" : "Aktivní"}
        </span>
      </div>
      <div className="panel backup">
        <h2>Záloha dat</h2>
        <p className="muted">
          Exportuj JSON a ulož kopii mimo zařízení. Import nahradí aktuální data
          a ponechá jednu místní kopii předchozího stavu.
        </p>
        <button
          className="primary"
          disabled={storage.raw !== null}
          onClick={backup}
        >
          <Download size={17} /> Exportovat zálohu
        </button>
        <label className="secondary file-button">
          <Upload size={17} /> Importovat zálohu
          <input
            type="file"
            accept=".json,application/json"
            aria-label="Importovat zálohu"
            onChange={(e) => {
              const file = e.target.files?.[0];
              e.target.value = "";
              if (file) void restore(() => file.text());
            }}
          />
        </label>
      </div>
      {storage.recoveryAvailable && (
        <div className="panel backup">
          <h2>Stav před poslední obnovou</h2>
          <button
            className="secondary"
            onClick={() => void restore(storage.getRecovery)}
          >
            Obnovit předchozí stav
          </button>
          <button
            className="secondary"
            onClick={() => {
              const raw = storage.getRecovery();
              if (raw !== null)
                downloadBackup(raw, "fitko-obnova-predchozi.json");
            }}
          >
            Stáhnout předchozí stav
          </button>
        </div>
      )}
      {(storage.raw !== null || storage.legacyDraftRaw) && (
        <button
          className="secondary"
          onClick={() =>
            downloadBackup(
              storage.raw ?? storage.legacyDraftRaw ?? "",
              "fitko-obnova-puvodni.json",
            )
          }
        >
          Stáhnout původní místní data
        </button>
      )}
      <div className="panel">
        <h2>Kopie mimo zařízení</h2>
        <p className="muted">
          Stažený soubor můžeš ručně uložit do soukromé složky na Google Drive.
          V Google Drive zvol soubor, který chceš nahrát.
        </p>
        <a
          href="https://drive.google.com/drive/my-drive"
          target="_blank"
          rel="noreferrer"
        >
          Otevřít Google Drive
        </a>
      </div>
      <button
        className="secondary"
        onClick={() => {
          if (confirm("Obnovit výchozí plány a smazat uložené záznamy?")) {
            void storage
              .write(() => initial, true)
              .then((saved) => {
                if (saved)
                  setToast(
                    "Výchozí data obnovena. Předchozí stav je dostupný v Nastavení.",
                  );
              });
          }
        }}
      >
        Obnovit výchozí data
      </button>
    </section>
  );
}
