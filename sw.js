const CACHE_NAME = "richgo-workers-v58-navigation-freshness";
const APP_SHELL = [
  "/",
  "/index.html",
  "/offline.html",
  "/styles.css",
  "/home-ui.css",
  "/profile-ui.css",
  "/upload-ui.css",
  "/rewards-ui.css",
  "/app.js",
  "/config.js",
  "/src/core/app-runtime.mjs",
  "/src/core/format.mjs",
  "/src/core/router.mjs",
  "/src/core/state.mjs",
  "/src/features/auth/view.mjs",
  "/src/features/home/home.css",
  "/src/features/home/journey.mjs",
  "/src/features/profile/profile.css",
  "/src/features/rewards/rewards.css",
  "/src/features/studio/media-rules.mjs",
  "/src/features/studio/upload.css",
  "/src/features/wallet/quote.mjs",
  "/src/services/supabase-client.mjs",
  "/src/styles/base.css",
  "/src/styles/components.css",
  "/src/styles/tokens.css",
  "/src/ui/components.mjs",
  "/src/ui/icons.mjs",
  "/src/features/inbox/view.mjs",
  "/src/features/notifications/view.mjs",
  "/src/features/profile/view.mjs",
  "/src/features/settings/view.mjs",
  "/src/features/studio/detail-view.mjs",
  "/src/features/wallet/view.mjs",
  "/src/features/auth/controller.mjs",
  "/src/services/media-storage.mjs",
  "/src/services/query.mjs",
  "/src/styles/public-pages.css",
  "/manifest.webmanifest",
  "/assets/icon.svg",
  "/assets/mark.svg",
  "/assets/icon-192.png",
  "/assets/apple-touch-icon.png"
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

  // Always ask the live deployment first for document navigations, the app
  // shell and code. A warmed direct route must not hide newer HTML.
  const isAppFile =
    request.mode === "navigate" ||
    url.pathname === "/" ||
    url.pathname === "/index.html" ||
    url.pathname === "/app.js" ||
    url.pathname === "/styles.css" ||
    url.pathname === "/home-ui.css" ||
    url.pathname === "/profile-ui.css" ||
    url.pathname === "/upload-ui.css" ||
    url.pathname === "/rewards-ui.css" ||
    url.pathname === "/config.js" ||
    url.pathname === "/manifest.webmanifest" ||
    url.pathname === "/sw.js" ||
    url.pathname.startsWith("/src/");

  if (isAppFile) {
    event.respondWith(
      fetch(request, { cache: "no-store" }).then(function (response) {
        // Never persist query-bearing document URLs (e.g. auth callbacks).
        // Wait for the cache refresh before completing navigation, but a
        // cache quota/write failure must not hide a fresh network response.
        if (response && response.ok && url.pathname !== "/sw.js" && !(request.mode === "navigate" && url.search)) {
          const copy = response.clone();
          return caches.open(CACHE_NAME).then(function (cache) {
            return cache.put(request, copy);
          }).catch(function (error) {
            console.warn("RichGo cache refresh failed:", url.pathname, error);
          }).then(function () { return response; });
        }
        return response;
      }).catch(function () {
        return caches.match(request).then(function (cached) {
          return cached || caches.match(url.pathname).then(function (asset) {
            if (asset) return asset;
            if (request.mode === "navigate") return caches.match("/offline.html").then(function (off) { return off || caches.match("/index.html"); });
            return Response.error();
          });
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
      }).catch(function () {
        if (request.mode === "navigate") return caches.match("/offline.html");
        return Response.error();
      });
    })
  );
});
