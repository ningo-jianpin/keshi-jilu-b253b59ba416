/* 课时记录离线 Service Worker
 * index.html 里已经注册了 sw.js，但仓库里一直缺这个文件，
 * 注册 404 导致离线缓存从没生效过。补上这个文件后，
 * 用户联网打开一次页面即可安装，之后断网也能打开使用。
 * 数据仍存在手机本地 localStorage，与联网时同一份。
 * 字体也一起离线：可爱字体 ZCOOL KuaiLe 来自谷歌字体，
 * 首次联网加载时用到的字形文件会被缓存下来，
 * 之后断网打开，已看过的字仍是可爱字体；
 * 全新、从没在联网时显示过的生僻字会先用系统楷体兜底，
 * 下次联网打开一次就又会被缓存进来。
 */
const CACHE_NAME = 'keshi-jilu-v2';
const FONT_CACHE = 'keshi-jilu-fonts-v1';
const CORE = ['./', 'index.html'];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(CORE))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys.filter((k) => k !== CACHE_NAME && k !== FONT_CACHE).map((k) => caches.delete(k))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  // 谷歌字体：CSS 和 woff2 字形文件，缓存优先，断网用缓存
  if (url.origin === 'https://fonts.googleapis.com' ||
      url.origin === 'https://fonts.gstatic.com' ||
      url.origin === 'https://fonts.googleapis.cn') {
    event.respondWith(
      caches.open(FONT_CACHE).then((cache) =>
        cache.match(req).then((cached) => {
          const network = fetch(req).then((res) => {
            if (res && res.ok) cache.put(req, res.clone());
            return res;
          }).catch(() => cached);
          return cached || network;
        })
      )
    );
    return;
  }

  // 只缓存本站；其他外站请求直接走网络
  if (url.origin !== self.location.origin) return;

  event.respondWith(
    caches.match(req, { ignoreSearch: true }).then((cached) => {
      const network = fetch(req).then((res) => {
        if (res && res.ok) {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, copy));
        }
        return res;
      }).catch(() => cached);
      // 页面导航：有缓存先用缓存，断网也不白屏
      if (req.mode === 'navigate') return cached || network;
      return cached || network;
    })
  );
});
