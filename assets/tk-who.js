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
