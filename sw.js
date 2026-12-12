/**
 * BLESS KART — Service Worker PWA 100% Offline (solo para HTTPS / GitHub Pages / localhost)
 * Permite instalar en Android e iOS y jugar sin internet tras la primera visita.
 */
'use strict';

var CACHE_NAME = 'bless-kart-pwa-v81';
var ASSETS_PRECACHE = [
  './',
  './index.html',
  './style.css',
  './css/copa-navidad.css',
  './manifest.webmanifest',
  './assets/favicon.svg',
  './assets/logo.svg',
  './assets/icon-192.png',
  './assets/icon-512.png',
  './assets/og-cover.png',
  './lib/three.min.js',
  './js/config.js',
  './js/storage.js',
  './js/audio.js',
  './js/world/skybox.js',
  './js/world/biomes/track-planeta.js',
  './js/world/biomes/track-alba.js',
  './js/world/biomes/track-finca.js',
  './js/world/biomes/track-estrella.js',
  './js/world/track.js',
  './js/entities/items.js',
  './js/entities/player.js',
  './js/entities/ai-rival.js',
  './js/ui/hud.js',
  './js/story.js',
  './js/copa-navidad.js',
  './js/game.js'
];

self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(CACHE_NAME).then(function (cache) {
      return cache.addAll(ASSETS_PRECACHE);
    }).then(function () {
      return self.skipWaiting();
    })
  );
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(
        keys.map(function (k) {
          if (k !== CACHE_NAME) {
            return caches.delete(k);
          }
          return null;
        })
      );
    }).then(function () {
      return self.clients.claim();
    })
  );
});

self.addEventListener('fetch', function (event) {
  var req = event.request;
  if (req.method !== 'GET') return;

  var url;
  try {
    url = new URL(req.url);
  } catch (e) {
    return;
  }
  if (url.origin !== self.location.origin) return;

  // Estrategia Network-First con fallback a caché para tener siempre la última versión de GitHub Pages y soporte 100% offline
  event.respondWith(
    fetch(req).then(function (networkRes) {
      if (networkRes && networkRes.status === 200 && networkRes.type === 'basic') {
        var copia = networkRes.clone();
        caches.open(CACHE_NAME).then(function (cache) {
          cache.put(req, copia);
        });
      }
      return networkRes;
    }).catch(function () {
      return caches.match(req, { ignoreSearch: true }).then(function (cached) {
        if (cached) return cached;
        if (req.mode === 'navigate') {
          return caches.match('./index.html');
        }
        return new Response('', { status: 503, statusText: 'Offline' });
      });
    })
  );
});
