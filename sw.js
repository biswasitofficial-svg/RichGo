const CACHE_NAME = "richgo-workers-v41-branded-email-verification";
const APP_SHELL = [
  "/",
  "/index.html",
  "/styles.css",
  "/home-ui.css",
  "/profile-ui.css",
  "/upload-ui.css",
  "/rewards-ui.css",
  "/app.js",
  "/config.js",
  "/manifest.webmanifest",
  "/assets/icon.svg",
  "/assets/mark.svg"
];

self.addEventListener("install", function (event) {
  event.waitUntil(
    caches.open(CACHE_NAME).then(function (cache) {
      return Promise.allSettled(APP_SHELL.map(function (path) {
        return cache.add(path).catch(function (error) {
          console.warn("RichGo shell asset could not be cached:", path, error);
        });
      }));
    })
  );
  self.skipWaiting();
});

self.addEventListener("activate", function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(
        keys.filter(function (key) {
          return key.startsWith("richgo-workers-") && key !== CACHE_NAME;
        }).map(function (key) {
          return caches.delete(key);
        })
      );
    }).then(function () {
      return self.clients.claim();
    })
  );
});

self.addEventListener("fetch", function (event) {
  const request = event.request;
  const url = new URL(request.url);

  if (request.method !== "GET" || url.origin !== self.location.origin) return;
  if (
    url.pathname.startsWith("/rest/") ||
    url.pathname.startsWith("/auth/") ||
    url.pathname.startsWith("/storage/") ||
    url.pathname.startsWith("/functions/")
  ) return;

  // Always ask the live deployment first for the app shell and code.
  // This prevents an old cached JS/CSS bundle from hiding new releases.
  const isAppFile =
    url.pathname === "/" ||
    url.pathname === "/index.html" ||
    url.pathname === "/app.js" ||
    url.pathname === "/styles.css" ||
    url.pathname === "/home-ui.css" ||
    url.pathname === "/profile-ui.css" ||
    url.pathname === "/upload-ui.css" ||
    url.pathname === "/rewards-ui.css" ||
    url.pathname === "/config.js" ||
    url.pathname === "/sw.js";

  if (isAppFile) {
    event.respondWith(
      fetch(request, { cache: "no-store" }).then(function (response) {
        if (response && response.ok && url.pathname !== "/sw.js") {
          const copy = response.clone();
          caches.open(CACHE_NAME).then(function (cache) {
            cache.put(request, copy);
          });
        }
        return response;
      }).catch(function () {
        return caches.match(request).then(function (cached) {
          return cached || caches.match(url.pathname).then(function(asset){return asset || (request.mode === "navigate" ? caches.match("/index.html") : Response.error());});
        });
      })
    );
    return;
  }

  event.respondWith(
    caches.match(request).then(function (cached) {
      if (cached) return cached;
      return fetch(request).then(function (response) {
        if (response && response.ok) {
          const copy = response.clone();
          caches.open(CACHE_NAME).then(function (cache) {
            cache.put(request, copy);
          });
        }
        return response;
      });
    })
  );
});
