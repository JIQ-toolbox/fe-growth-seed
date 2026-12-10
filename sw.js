/* 离线优先：页面与资源先读缓存，联网时后台更新。
   从主屏幕打开时不再等待网络，避免黑屏/白屏。 */
const CACHE = 'fegs-v4';
const ASSETS = [
  './', './index.html', './manifest.webmanifest', './map.webp',
  './icon.svg', './icon-192.png', './icon-512.png', './apple-touch-icon.png',
  './icons/城镇.webp', './icons/神殿.webp', './icons/迷宫.webp', './icons/帝都.webp',
  './icons/特殊地点.webp', './icons/采集矿石.webp', './icons/采集蔬菜.webp',
  './icons/采集鱼.webp', './icons/餐饮.webp', './icons/车站.webp', './icons/道具.webp'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE)
      .then(cache => cache.addAll(ASSETS).catch(() => {}))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;

  // 页面导航：缓存优先，立即显示；同时后台拉取新版本
  if (req.mode === 'navigate') {
    event.respondWith(
      caches.match('./index.html').then(hit => {
        fetch(req).then(res => {
          if (res && res.ok) {
            const copy = res.clone();
            caches.open(CACHE).then(c => c.put('./index.html', copy)).catch(() => {});
          }
        }).catch(() => {});
        return hit || fetch(req).catch(() => caches.match('./'));
      })
    );
    return;
  }

  // 其他资源：缓存优先，缺失时走网络并回填
  event.respondWith(
    caches.match(req).then(hit => hit || fetch(req).then(res => {
      if (res && res.ok) {
        const copy = res.clone();
        caches.open(CACHE).then(c => c.put(req, copy)).catch(() => {});
      }
      return res;
    }))
  );
});
