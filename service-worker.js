const CACHE_NAME = 'municipality-car-v1';
const assets = [
  './',
  './index.html',
  './admin.html'
];

// ทำการบันทึกไฟล์หน้าเว็บลง Cache เมื่อติดตั้งแอปครั้งแรก
self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache => {
      return cache.addAll(assets);
    })
  );
});

// เรียกใช้งานไฟล์จาก Cache เพื่อความรวดเร็ว
self.addEventListener('fetch', event => {
  event.respondWith(
    caches.match(event.request).then(cachedResponse => {
      return cachedResponse || fetch(event.request);
    })
  );
});