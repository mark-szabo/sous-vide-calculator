const scope = new URL(self.registration.scope);
const cachePrefix = `sous-vide-calculator:${scope.href}:`;
const version = "1";
const cacheName = cachePrefix + version;
const shell = [
  "index.html", "manifest.webmanifest", "data.json", "pwa.js",
  "main.js", "cooking.js", "library.js", "overview.js", "media.js", "measurements.js",
  ...["library", "chefsteps", "web", "overview-web", "cooking-web", "controls-web"].map(name => `css/${name}.css`),
  ...["Akkurat", "Akkurat-Bold", "Akkurat-Light", "CircularStd-Bold", "CircularStd-Book",
    "CircularStd-Medium"].map(name => `fonts/${name}.otf`),
  ...["arrow", "bulb", "close", "cog", "collection", "home-menu", "imagePlaceholder", "no-results",
    "play", "search", "small-filled-star", "spanner", "spanner-down", "steps", "temp-switcher", "tick",
    "time-small"].map(name => `svg/${name}.svg`),
  "images/pwa-192.png", "images/pwa-512.png",
];
const indexURL = new URL("index.html", scope).href;
const catalogURL = new URL("data.json", scope).href;
const shellURLs = new Set(shell.map(path => new URL(path, scope).href));

async function cacheHomeArtwork(cache) {
  const catalog = await (await cache.match(catalogURL)).json();
  const collections = new Map(catalog.collections.map(collection => [collection.slug, collection]));
  const guides = new Map(catalog.guides.map(guide => [guide.slug, guide]));
  const homeItems = ["home-filters", "home-collections"].flatMap(key => collections.get(key)?.items ?? []);
  const artwork = [
    guides.get("pro-salmon")?.thumbnail,
    ...homeItems.map(item => (collections.get(item.slug) ?? guides.get(item.slug))?.thumbnail),
  ];
  await Promise.allSettled([...new Set(artwork)].filter(path => path?.startsWith("assets/")).map(path => {
    const encoded = path.split("/").map(encodeURIComponent).join("/");
    return cache.add(new URL(`media/${encoded}`, scope));
  }));
}

self.addEventListener("install", event => {
  event.waitUntil((async () => {
    const cache = await caches.open(cacheName);
    await cache.addAll([...shellURLs].map(url => new Request(url, {cache: "reload"})));
    await cacheHomeArtwork(cache);
  })());
});

self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    const oldVersions = (await caches.keys()).filter(key => key.startsWith(cachePrefix) && key !== cacheName);
    await Promise.all(oldVersions.map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

async function cachedFirst(request, key = request) {
  const cache = await caches.open(cacheName);
  return await cache.match(key) ?? fetch(request);
}

self.addEventListener("fetch", event => {
  const {request} = event;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== scope.origin) return;

  if (request.mode === "navigate" && (url.pathname === scope.pathname || url.pathname === new URL(indexURL).pathname)) {
    event.respondWith(cachedFirst(request, indexURL));
  } else if (shellURLs.has(url.href) || (request.destination === "image" && url.pathname.startsWith(scope.pathname + "media/"))) {
    event.respondWith(cachedFirst(request));
  }
});
