/* 툴킷 로그인 정보를 쓰기 요청에 같이 실어 보낸다 → 서버가 "누가 했는지" 기록한다.
   로그인 안 돼 있으면 아무것도 더하지 않는다(요청은 그대로 가고, 서버에는 '미확인'으로 남는다). */
function tkWho(body) {
  try {
    var a = JSON.parse(localStorage.getItem('buyest.dash.auth') || 'null');
    if (a && a.id && a.pass) { body.tk_user = a.id; body.tk_pass = a.pass; }
  } catch (e) {}
  return body;
}

/* GET·폼·gzip 업로드처럼 JSON 본문에 못 싣는 요청은 헤더로 보낸다(서버가 X-TK-User / X-TK-Pass 를 읽는다).
   한글 아이디·비밀번호도 안전하게 가도록 인코딩한다. 로그인 안 돼 있으면 빈 객체. */
function tkWhoHeaders() {
  var h = {};
  try {
    var a = JSON.parse(localStorage.getItem('buyest.dash.auth') || 'null');
    if (a && a.id && a.pass) { h['X-TK-User'] = encodeURIComponent(a.id); h['X-TK-Pass'] = encodeURIComponent(a.pass); }
  } catch (e) {}
  return h;
}


/* ── 잠금 대상 API 자동 첨부 ─────────────────────────────────────────────
   아래 목록의 buyest.co.kr/*_api.php 로 가는 fetch 에 로그인 정보 헤더를 자동으로 붙인다.
   (바코드 4종과, 이미 본문으로 로그인을 확인하는 API 는 목록에 없으므로 건드리지 않는다.)
   로그인 안 돼 있으면 아무것도 붙이지 않는다. */
(function () {
  if (window.__tkFetchShim || typeof window.fetch !== 'function') return;
  window.__tkFetchShim = true;
  var RX = /^https:\/\/buyest\.co\.kr\/(buyest_stock_snapshot|product_card|stock_add_convert|sync_status)_api\.php(\?|$)/;
  var orig = window.fetch;
  window.fetch = function (input, init) {
    try {
      if (typeof input === 'string' && RX.test(input)) {
        var h = tkWhoHeaders();
        if (h['X-TK-User']) {
          init = init ? Object.assign({}, init) : {};
          var hd = new Headers(init.headers || {});
          hd.set('X-TK-User', h['X-TK-User']);
          hd.set('X-TK-Pass', h['X-TK-Pass']);
          init.headers = hd;
        }
      }
    } catch (e) {}
    return orig.call(this, input, init);
  };
})();
