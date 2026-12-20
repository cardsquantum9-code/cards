// بيخلي الصفحات اللي فتحها الطالب تشتغل بدون نت.
// دايماً بياخد النسخة الجديدة من النت أول، وبيرجع للمحفوظة بس إذا ما في نت.
const CACHE = "cards";

self.addEventListener("install", (event) => {
  self.skipWaiting();
  event.waitUntil(caches.open(CACHE).then((c) => c.addAll(["./", "index.html"])));
});
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));

self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);
  const ours = url.origin === location.origin && !url.pathname.endsWith("version.txt");
  const font = /^fonts\.(googleapis|gstatic)\.com$/.test(url.hostname);
  if (request.method !== "GET" || !(ours || font)) return;
  event.respondWith(
    fetch(request).then((response) => {
      if (response.status === 200 || response.type === "opaque") {
        const copy = response.clone();
        event.waitUntil(caches.open(CACHE).then((c) => c.put(request, copy)));
      }
      return response;
    }).catch(async () => (await caches.match(request, { ignoreSearch: ours })) || Response.error())
  );
});
