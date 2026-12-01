/* BUYEST Toolkit — 최소 서비스 워커
   목적: (1) 홈 화면 추가/설치가 가능하도록 (크롬은 fetch 핸들러가 있는 서비스워커를 요구),
        (2) 정적 껍데기(HTML/아이콘/라이브러리)를 캐시해서 오프라인이거나 네트워크가
            느릴 때도 앱은 뜨도록.
   절대 하지 않는 것: toolkit_dashboard_api.php 응답 캐싱 — 로그인/캘린더/할일처럼
   실시간으로 바뀌어야 하는 데이터라 여기서 캐시하면 오래된 값을 보여주게 된다. */
// v8: 503 같은 오류 응답이 캐시에 남아 복구가 안 되던 문제 수정 — 버전을 올려 옛 캐시(오류 응답 포함)를 한 번에 비운다
var CACHE_NAME = 'buyest-toolkit-shell-v8';
var SHELL_FILES = [
  './index.html',
  './assets/manifest.json',
  './assets/icon-192.png',
  './assets/icon-512.png'
];

self.addEventListener('install', function(e){
  self.skipWaiting();
  e.waitUntil(
    caches.open(CACHE_NAME).then(function(cache){ return cache.addAll(SHELL_FILES); })
  );
});

self.addEventListener('activate', function(e){
  e.waitUntil(
    caches.keys().then(function(keys){
      return Promise.all(keys.filter(function(k){ return k !== CACHE_NAME; }).map(function(k){ return caches.delete(k); }));
    }).then(function(){ return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function(e){
  var url = e.request.url;
  if (e.request.method !== 'GET') return;                 // POST(API 저장 등)는 그대로 네트워크로
  if (url.indexOf('toolkit_dashboard_api.php') !== -1) return; // 동적 데이터는 절대 캐시 안 함
  if (url.indexOf(self.location.origin) !== 0) return;    // 다른 사이트(글꼴 등)는 브라우저 기본 캐시에 맡김

  var isLib = url.indexOf('/assets/libs/') !== -1 || url.indexOf('/assets/fonts/') !== -1;   // 라이브러리·폰트는 거의 안 바뀌므로 캐시 우선
  // 정상 응답(200)만 저장한다. 503·404 같은 오류를 저장하면 서버가 복구된 뒤에도 계속 오류 파일을 쓰게 된다.
  var okRes = function(res){ return !!res && res.status === 200 && (res.type === 'basic' || res.type === 'default'); };
  var cacheIt = function(res){
    if (okRes(res)) {
      var copy = res.clone();
      caches.open(CACHE_NAME).then(function(cache){ cache.put(e.request, copy); });
    }
    return res;
  };
  // 저장본이 정상일 때만 쓴다. 옛 버전에서 오류 응답이 저장돼 있었다면 지우고 네트워크로 다시 받는다.
  var goodCached = function(){
    return caches.match(e.request).then(function(cached){
      if (!cached) return null;
      if (cached.status === 200) return cached;
      return caches.open(CACHE_NAME).then(function(cache){ return cache.delete(e.request); }).then(function(){ return null; });
    });
  };

  if (isLib) {
    // 큰 라이브러리(xlsx/pdf/tesseract)는 거의 안 바뀌므로 캐시 우선 — 재방문 시 다시 받지 않는다
    e.respondWith(
      goodCached().then(function(cached){
        return cached || fetch(e.request).then(cacheIt);
      })
    );
    return;
  }

  // 화면(HTML 등)은 최신을 우선하되, 네트워크가 2.5초 안에 답이 없으면 저장본으로 먼저 띄운다 (느린 회선 대응)
  e.respondWith(
    new Promise(function(resolve){
      var settled = false;
      var timer = setTimeout(function(){
        goodCached().then(function(cached){ if(cached && !settled){ settled = true; resolve(cached); } });
      }, 2500);
      // cache:'no-cache' = 브라우저 HTTP 캐시를 그냥 쓰지 않고 서버에 "바뀌었나?"(ETag)를 먼저 물어본다.
      // GitHub Pages가 모든 파일에 max-age=600(10분)을 붙여서, 이게 없으면 배포 후 최대 10분간 옛 화면(pos.html 등)이 뜬다.
      // 안 바뀌었으면 304라 가볍다.
      fetch(e.request, {cache: 'no-cache'}).then(function(res){
        clearTimeout(timer);
        if(settled){ cacheIt(res); return; }
        if(okRes(res) || res.status === 404){ settled = true; resolve(cacheIt(res)); return; }
        // 서버 오류(5xx 등)면 정상 저장본이 있을 때 그걸 먼저 보여준다
        goodCached().then(function(cached){ if(!settled){ settled = true; resolve(cached || res); } });
      }).catch(function(){
        clearTimeout(timer);
        if(settled) return;
        goodCached().then(function(cached){
          return cached || caches.match('./index.html');
        }).then(function(r){ settled = true; resolve(r || Response.error()); });
      });
    })
  );
});
