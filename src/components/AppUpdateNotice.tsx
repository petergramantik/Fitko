import { useEffect, useState } from "react";

export function AppUpdateNotice() {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    if (!import.meta.env.PROD || !("serviceWorker" in navigator)) return;
    const serviceWorker = navigator.serviceWorker;
    let registration: ServiceWorkerRegistration | undefined;
    let observed: ServiceWorker | null = null;
    let disposed = false;
    let checkedAt = Date.now();
    const sync = () => {
      if (!disposed)
        setReady(
          Boolean(
            serviceWorker.controller &&
              registration?.waiting?.state === "installed",
          ),
        );
    };
    const watchInstallation = () => {
      observed?.removeEventListener("statechange", sync);
      observed = registration?.installing ?? null;
      observed?.addEventListener("statechange", sync);
      sync();
    };
    const onVisible = () => {
      if (document.visibilityState !== "visible") return;
      sync();
      if (!registration || Date.now() - checkedAt < 60_000) return;
      checkedAt = Date.now();
      void registration.update().catch(() => {});
    };
    void serviceWorker
      .register(import.meta.env.BASE_URL + "sw.js", { updateViaCache: "none" })
      .then((current) => {
        if (disposed) return;
        registration = current;
        registration.addEventListener("updatefound", watchInstallation);
        watchInstallation();
      })
      .catch(() => {});
    serviceWorker.addEventListener("controllerchange", sync);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      disposed = true;
      observed?.removeEventListener("statechange", sync);
      registration?.removeEventListener("updatefound", watchInstallation);
      serviceWorker.removeEventListener("controllerchange", sync);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, []);

  if (!ready) return null;
  return (
    <p className="app-update-notice" role="status">
      <strong>Nová verze Fitka je připravená.</strong> Zavři všechny karty i
      okna Fitka a pak aplikaci otevři znovu.
    </p>
  );
}
