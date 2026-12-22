// 12-22 게임이 새 주소로 이사했다. 옛 주소의 저장해 둔 파일(캐시)을 비우고 서비스 워커를 내려, 이사 안내 화면이 뜨게 한다.
// 사이트(직무사전)의 캐시는 'jz-' 로 시작해 건드리지 않는다. 게임 캐시만 'a6-' 로 시작한다. 브라우저 저장(localStorage)은 지우지 않는다.
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => {
  e.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((k) => k.indexOf("a6-") === 0).map((k) => caches.delete(k)));
    await self.registration.unregister();
    const open = await self.clients.matchAll({ type: "window" });
    open.forEach((c) => c.navigate(c.url).catch(() => {}));
  })());
});
