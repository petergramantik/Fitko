const CACHE_PREFIX = "fitko-shell-";
const CACHE = CACHE_PREFIX + "__FITKO_CACHE_VERSION__";
const BASE = "__FITKO_BASE_URL__";
const SHELL = "__FITKO_APP_SHELL__";
const ASSETS = new Set(SHELL);

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) =>
        cache.addAll(
          SHELL.map((path) => new Request(path, { cache: "reload" })),
        ),
      ),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key.startsWith(CACHE_PREFIX) && key !== CACHE)
            .map((key) => caches.delete(key)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== self.location.origin) return;
  const index = BASE + "index.html";
  const shellNavigation =
    request.mode === "navigate" && [BASE, index].includes(url.pathname);
  if (!shellNavigation && !ASSETS.has(url.pathname)) return;
  event.respondWith(
    caches
      .open(CACHE)
      .then((cache) => cache.match(shellNavigation ? index : url.pathname))
      .then((response) => response || fetch(request)),
  );
});
