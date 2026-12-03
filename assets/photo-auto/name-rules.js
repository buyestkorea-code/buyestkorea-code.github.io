/* 상품명 안전장치 (사진자동화 · 자동등록 공용)
 * 1) 80바이트 초과 금지 — 한글·전각 문자 2바이트, 영문·숫자·공백·기호 1바이트(오픈마켓·사방넷 방식)
 * 2) 금칙어 포함 금지 — 아래 BANNED 목록에 단어를 넣으면 바로 적용(대소문자·띄어쓰기 무시)
 */
(function(root){
  'use strict';
  var MAX_BYTES=80;
  /* ★ 금칙어 목록 (12-02 사장님 지정). 추가·삭제는 여기만 고치면 된다.
   *  - 한글·기호: 상품명 어디에 들어 있어도 차단(띄어쓰기 무시)
   *  - 영문·숫자로만 된 단어: 단어 단위로만 차단(예: ST는 'ST'만, STONE·STELLA는 통과)
   *  - '단어|바꿀말' 로 적으면 안내 문구에 바꿀 말을 같이 보여 준다 */
  var BANNED=[
    '모노그램','레플리카','래플리카','&','에로우','애로우','스타일','트윌리','패치 맨','덩크 로우','에어맥스','테디베어',
    '스웻셔츠|스웨트셔츠','스웻|스웨트','나이키','세일','팬텀','에코','TENCEL','텐셀','Ecovero','에코베로','Lenzing','렌징',
    "'","’",'에코레더','에코 레더','에코퍼','에코 퍼','ST'
  ];

  function norm(s){ return String(s==null?'':s).replace(/\s*\n\s*/g,' ').trim(); }
  function bytes(s){ var n=0; for(var ch of norm(s)) n+=ch.codePointAt(0)<128?1:2; return n; }
  function parse(w){ var a=String(w||'').split('|'); return {w:a[0].trim(),fix:(a[1]||'').trim()}; }
  function esc(x){ return x.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'); }
  /* 걸린 금칙어 목록: [{w:'스웻셔츠',fix:'스웨트셔츠'}, …] */
  function bannedHits(s){
    var a=norm(s), b=a.replace(/\s+/g,'').toLowerCase(), al=a.toLowerCase(), out=[];
    BANNED.forEach(function(e){ var o=parse(e), x=o.w.toLowerCase(); if(!x) return;
      var hit;
      if(/^[a-z0-9]+$/i.test(x)) hit=new RegExp('(^|[^a-z0-9])'+esc(x)+'(?![a-z0-9])','i').test(a);
      else hit=al.indexOf(x)>=0||b.indexOf(x.replace(/\s+/g,''))>=0;
      if(hit&&!out.some(function(y){return y.w===o.w;})) out.push(o); });
    /* 더 긴 금칙어에 포함된 짧은 것은 빼고 보여 준다(스웻셔츠가 걸리면 스웻은 생략) */
    return out.filter(function(o){ return !out.some(function(y){ return y!==o&&y.w.length>o.w.length&&y.w.toLowerCase().replace(/\s+/g,'').indexOf(o.w.toLowerCase().replace(/\s+/g,''))>=0; }); });
  }
  function banned(s){ return bannedHits(s).map(function(o){ return o.w; }); }
  /* 맨 앞 한글 브랜드(예: '몽클레르 26FW …'의 몽클레르)는 80바이트 계산에서 뺀다 — photo-auto parseName 과 같은 규칙 */
  function stripBrand(s){ var t=norm(s).split(/\s+/).filter(Boolean); if(t.length&&/[가-힣]/.test(t[0])&&!/^\d{2}[A-Za-z]{2,3}$/.test(t[0])) t=t.slice(1); return t.join(' '); }
  function check(s,opt){ var n=bytes(opt&&opt.skipBrand?stripBrand(s):s), bw=banned(s); return {bytes:n,max:MAX_BYTES,over:n>MAX_BYTES,banned:bw,ok:n<=MAX_BYTES&&!bw.length,empty:!norm(s)}; }
  /* 문제 문구 목록(없으면 빈 배열). label 예: '상품명' */
  function problems(s,label,opt){
    var r=check(s,opt), p=[], L=label?label+': ':'';
    if(r.empty) return p;
    if(r.over) p.push(L+r.bytes+'바이트'+(opt&&opt.skipBrand?'(맨 앞 브랜드 제외)':'')+' — 80바이트를 넘어 등록이 안됩니다. '+(r.bytes-MAX_BYTES)+'바이트 줄여 주세요.');
    var hs=bannedHits(s); if(hs.length) p.push(L+'금칙어 '+hs.map(function(o){ return '"'+o.w+'"'+(o.fix?'(→ "'+o.fix+'"로 바꿔 등록)':''); }).join(', ')+' 이(가) 있어 등록이 안됩니다.');
    return p;
  }

  /* 입력칸 옆에 바이트 표시 칸을 붙인다 */
  function attach(el,opt){ opt=opt||{};
    if(!el||el.__nameRule) return; el.__nameRule=true;
    var css=document.getElementById('nameRuleCss');
    if(!css){ css=document.createElement('style'); css.id='nameRuleCss';
      css.textContent='.nrwrap{display:flex;gap:8px;align-items:stretch}.nrwrap>input,.nrwrap>textarea{flex:1;min-width:0}'+
        '.nrbox{flex:0 0 auto;min-width:96px;display:flex;flex-direction:column;justify-content:center;align-items:center;border:1px solid var(--line,#ddd);border-radius:8px;padding:4px 8px;font-size:12px;line-height:1.35;background:var(--okbg,#ecf8f5);color:var(--ok,#0f766e);font-weight:700;white-space:nowrap}'+
        '.nrbox small{font-weight:500;font-size:11px}.nrbox.bad{background:var(--badbg,#fdeceb);color:var(--bad,#b42318);border-color:var(--bad,#b42318)}'+
        '.nrmsg{color:var(--bad,#b42318);font-weight:700;font-size:12.5px;margin-top:4px}.nrbadinp{border-color:var(--bad,#b42318)!important;background:var(--badbg,#fdeceb)!important}';
      document.head.appendChild(css); }
    var wrap=document.createElement('div'); wrap.className='nrwrap';
    el.parentNode.insertBefore(wrap,el); wrap.appendChild(el);
    var box=document.createElement('div'); box.className='nrbox'; box.setAttribute('aria-live','polite'); wrap.appendChild(box);
    var m=document.createElement('div'); m.className='nrmsg'; m.style.display='none'; wrap.parentNode.insertBefore(m,wrap.nextSibling);
    function upd(ev){
      /* 한 줄 칸: 칸에 직접 붙여넣은 줄바꿈만 띄어쓰기로 바꾼다.
         미리보기 이미지에서 Ctrl+Enter 로 넣은 줄바꿈(상세 이미지의 줄 나눔)은 그대로 둔다 — 여기서 지우면 다음에 다시 그릴 때(저장·등록) 줄바꿈이 풀린다 */
      if(opt.oneLine&&ev&&ev.type==='input'&&/[\r\n]/.test(el.value)){ el.value=el.value.replace(/\s*[\r\n]+\s*/g,' '); }
      if(opt.oneLine&&el.tagName==='TEXTAREA'){ var n=el.value.split('\n').length; if(el.rows!==n) el.rows=n; }
      var r=check(el.value,opt), p=problems(el.value,'',opt);
      box.innerHTML=r.bytes+' / '+MAX_BYTES+'<small>바이트'+(opt.skipBrand?' · 브랜드 제외':'')+'</small>';
      box.classList.toggle('bad',!r.ok); el.classList.toggle('nrbadinp',!r.ok);
      m.textContent=p.join(' '); m.style.display=p.length?'block':'none';
    }
    ['input','change','focus','blur'].forEach(function(e){ el.addEventListener(e,upd); });
    /* 프로그램이 값을 넣는 경우(작업 불러오기·색상변경 등)도 따라가도록 */
    var last=null; setInterval(function(){ if(el.value!==last){ last=el.value; upd(); } },500);
    upd();
  }

  root.NameRules={MAX_BYTES:MAX_BYTES,BANNED:BANNED,bytes:bytes,stripBrand:stripBrand,check:check,problems:problems,attach:attach};
})(window);
