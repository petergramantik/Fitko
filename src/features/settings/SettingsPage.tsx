import { useEffect, useState } from "react";
import { FullBackup } from "./FullBackup";
import {LocalSettings} from "./LocalSettings";
import { Download, Upload } from "lucide-react";
import { initial } from "../../data/initial";
import { validDate, validateData } from "../../dataValidation.js";
import type { Data } from "../../domain/data";
import {
  mergeSetup,
  readSetup,
  readSetupLink,
  setupSports,
  type Setup,
} from "../../domain/setup";
import { downloadBackup, type useLocalData } from "../../storage/useLocalData";

export function SettingsPage({
  storage,
  date,
  setToast,
  setupCode,
  onSetupDone,
}: {
  storage: ReturnType<typeof useLocalData>;
  date: string;
  setToast: (message: string) => void;
  setupCode?: string;
  onSetupDone: () => void;
}) {
  return storage.data.planFormat===2?<LocalSettings storage={storage} date={date}/>:<PreviousSettings storage={storage} date={date} setToast={setToast} setupCode={setupCode} onSetupDone={onSetupDone}/>;
}
function PreviousSettings({storage,date,setToast,setupCode,onSetupDone}:{storage:ReturnType<typeof useLocalData>;date:string;setToast:(message:string)=>void;setupCode?:string;onSetupDone:()=>void}){
  const { data } = storage;
  const [setup, setSetup] = useState<Setup>();
  const [setupError, setSetupError] = useState("");
  const [firstMatch, setFirstMatch] = useState("");
  useEffect(() => {
    if (!setupCode) return;
    let mounted = true;
    void readSetupLink(setupCode).then(
      (result) => {
        if (mounted) setSetup(result);
      },
      () => {
        if (mounted)
          setSetupError("Odkaz na osobní nastavení se nepodařilo načíst.");
      },
    );
    return () => {
      mounted = false;
    };
  }, [setupCode]);
  const addSetup = async (candidate: Setup) => {
    if (
      firstMatch &&
      (!validDate(firstMatch) ||
        new Date(firstMatch + "T12:00:00").getDay() !== 5)
    ) {
      setSetupError("Vyber pátek, kterým začíná potvrzený dvojzápas.");
      return;
    }
    setSetupError("");
    const settings = setupSports(candidate, firstMatch, date);
    const saved = await storage.write((current) =>
      mergeSetup(current, settings),
    );
    setToast(
      saved
        ? "Osobní nastavení bylo přidáno."
        : "Nastavení už je v zařízení nebo se ho nepodařilo uložit.",
    );
    if (saved || data.setupIds?.includes(candidate.id)) {
      setSetup(undefined);
      onSetupDone();
    }
  };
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
      <FullBackup storage={storage} date={date}/>
      <div className="panel backup">
        <h2>Záloha původních dat (JSON)</h2>
        <p className="muted">
          Exportuj původní JSON bez přenosných plánů a jejich médií. Import nahradí původní data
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
      <div className="panel backup">
        <h2>Osobní nastavení</h2>
        <p className="muted">
          Přidá plány, vybavení, měření a aktivity k místním datům.
        </p>
        {setupError && <p role="alert">{setupError}</p>}
        {setup && (
          <div>
            {setup.revisePlans && (
              <p className="guide-focus">
                Nová verze aktualizuje osobní sestavy se stejným ID. Úpravu
                můžeš vrátit v sekci Trenér.
              </p>
            )}
            <p>
              {setup.data.workouts.length} sestavy ·{" "}
              {setup.data.equipment?.length ?? 0} položek vybavení ·{" "}
              {setup.data.bodyEntries?.length ?? 0} měření ·{" "}
              {setup.data.events.length} aktivity
            </p>
            {setup.sportCycle && (
              <label className="stack-label">
                První pátek se zápasy (volitelné)
                <input
                  type="date"
                  value={firstMatch}
                  onChange={(event) => setFirstMatch(event.target.value)}
                />
                <small>
                  Od tohoto termínu se přidá páteční a sobotní zápas každé dva
                  týdny. Termíny můžeš upravit v kalendáři.
                </small>
              </label>
            )}
            <div className="workout-actions">
              <button className="primary" onClick={() => void addSetup(setup)}>
                Přidat osobní nastavení
              </button>
              <button
                className="text-button"
                onClick={() => {
                  setSetup(undefined);
                  setFirstMatch("");
                  onSetupDone();
                }}
              >
                Zrušit
              </button>
            </div>
          </div>
        )}
        <label className="secondary file-button">
          <Upload size={17} /> Načíst osobní nastavení
          <input
            type="file"
            accept=".json,application/json"
            aria-label="Načíst osobní nastavení"
            onChange={async (event) => {
              const file = event.target.files?.[0];
              event.target.value = "";
              if (!file) return;
              try {
                setSetup(readSetup(await file.text()));
              } catch {
                setToast("Soubor osobního nastavení se nepodařilo načíst.");
              }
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
          if (confirm("Obnovit výchozí původní plány a smazat jejich uložené záznamy? Přenosné plány FITKO 2.0 zůstanou zachovány.")) {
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
