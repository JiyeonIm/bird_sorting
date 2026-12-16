// 오프라인 실행용 서비스 워커. 버전과 파일 목록은 빌드할 때 vite.config.js가 채운다.
const CACHE = 'bird-sorting-__VERSION__';
const FILES = [/* FILES */];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => k.startsWith('bird-sorting-') && k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

// ignoreVary: 서버가 Vary: Origin을 보내면 스크립트 요청이 저장본과 다르다고 판단되어 오프라인에서 빈 화면이 된다.
const cached = (key) => caches.match(key, { ignoreVary: true });

// 새 버전 화면을 받아 온다. 신호가 약해 2.5초 안에 못 받거나 오류가 나면 저장본을 쓴다.
async function page(request) {
  const saved = await cached('./');
  const fresh = fetch(request.url, { cache: 'no-cache' });
  if (!saved) return fresh;
  const slow = new Promise((done) => { setTimeout(done, 2500, saved); });
  return Promise.race([fresh.then((res) => (res.ok ? res : saved), () => saved), slow]);
}

// 화면(HTML)은 인터넷이 되면 새 버전을 쓴다. 이름에 해시가 붙은 나머지 파일은 저장본을 먼저 쓴다.
self.addEventListener('fetch', (e) => {
  const { request } = e;
  if (request.method !== 'GET' || new URL(request.url).origin !== location.origin) return;
  if (request.mode === 'navigate') {
    e.respondWith(page(request));
  } else {
    e.respondWith(cached(request).then((hit) => hit ?? fetch(request)));
  }
});
