/* 사진 자동화 — 자동누끼 탭
   이 PC에 설치된 누끼 엔진(http://127.0.0.1:7788)에 사진을 보내고 결과를 받는다.
   사진은 이 PC 밖으로 나가지 않는다. photo-auto.html 의 다른 탭 코드와 섞이지 않게 이 파일 안에서만 동작. */
(function(){
'use strict';
var ENGINE='http://127.0.0.1:7788';
var $=function(id){ return document.getElementById(id); };
var items=[], busy=false, engineOk=false;

function esc(s){ return String(s).replace(/[&<>"]/g,function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]; }); }

/* ---------- 탭 전환 (season.js 의 setTab 과 같이 동작) ---------- */
function showNukki(on){
  document.body.classList.toggle('tabnukki',on);
  var t=$('tabNukki'); t.classList.toggle('on',on); t.setAttribute('aria-selected',on?'true':'false');
  if(on){
    ['tabNew','tabSeason','tabColor'].forEach(function(id){ var b=$(id); if(b){ b.classList.remove('on'); b.setAttribute('aria-selected','false'); } });
    checkEngine();
  }
  try{ if(on) sessionStorage.setItem('photoAutoTab','nukki'); }catch(e){}
}

/* ---------- 엔진 연결 ---------- */
function setEngine(state,text){
  var el=$('nkEngine'); el.className='nk-engine '+state; $('nkEngineTxt').innerHTML=text;
  $('nkHelp').style.display=state==='off'?'block':'none';
  engineOk=state==='on'; syncBtns();
}
function checkEngine(){
  setEngine('wait','이 PC의 누끼 엔진 확인 중…');
  var ctl=new AbortController(); var tm=setTimeout(function(){ ctl.abort(); },4000);
  fetch(ENGINE+'/health',{signal:ctl.signal}).then(function(r){ return r.json(); }).then(function(j){
    clearTimeout(tm);
    var hw=/Cpu/i.test(j.provider)?'CPU (그래픽카드 없이 · 장당 20초 안팎)':'그래픽카드 사용';
    setEngine('on','이 PC의 누끼 엔진 연결됨 <span class="hint">· '+esc(hw)+' · v'+esc(j.version)+'</span>');
  }).catch(function(){
    clearTimeout(tm);
    setEngine('off','이 PC에서 누끼 엔진이 꺼져 있어요');
  });
}

/* ---------- 사진 담기 ---------- */
function addFiles(list){
  [].slice.call(list).forEach(function(f){
    if(!/^image\//.test(f.type) && !/\.(jpe?g|png|webp|bmp|tiff?)$/i.test(f.name)) return;
    items.push({id:Math.random().toString(36).slice(2),file:f,src:URL.createObjectURL(f),state:'wait',out:null,url:null,info:null,err:''});
  });
  draw(); syncBtns();
}

function opts(){
  var sq=$('nkSquare').value, bg=$('nkBg').value;
  return {bg:bg, square:sq==='0'?0:+sq, margin:sq==='0'&&!$('nkTrim').checked?-1:(+$('nkMargin').value||0)/100, keep:$('nkKeep').value, fmt:bg==='white'?'jpg':'png'};
}
function syncBtns(){
  var waiting=items.some(function(x){ return x.state==='wait'||x.state==='err'; });
  $('nkRun').disabled=!engineOk||busy||!waiting;
  $('nkZip').disabled=busy||!items.some(function(x){ return x.state==='done'; });
  $('nkClear').disabled=busy||!items.length;
  $('nkTrimRow').style.display=$('nkSquare').value==='0'?'':'none';
}

/* ---------- 처리 ---------- */
function runAll(){
  if(busy||!engineOk) return;
  busy=true; syncBtns();
  var o=opts(), todo=items.filter(function(x){ return x.state==='wait'||x.state==='err'; }), n=0;
  (function next(){
    if(!todo.length){ busy=false; syncBtns(); $('nkStatus').textContent=n?n+'장 처리 끝':''; return; }
    var it=todo.shift(); n++;
    it.state='run'; it.err=''; draw();
    $('nkStatus').textContent='처리 중 '+n+' / '+(n+todo.length);
    var fd=new FormData();
    fd.append('file',it.file,it.file.name); fd.append('bg',o.bg); fd.append('margin',o.margin);
    fd.append('square',o.square); fd.append('keep_parts',o.keep); fd.append('fmt',o.fmt);
    fetch(ENGINE+'/cutout',{method:'POST',body:fd}).then(function(r){
      if(!r.ok) return r.json().then(function(j){ throw new Error(j.error||('오류 '+r.status)); },function(){ throw new Error('오류 '+r.status); });
      var h=r.headers.get('X-Nukki-Info'); try{ it.info=h?JSON.parse(decodeURIComponent(escape(atob(h)))):null; }catch(e){ it.info=null; }
      return r.blob();
    }).then(function(b){
      if(it.url) URL.revokeObjectURL(it.url);
      it.out=b; it.url=URL.createObjectURL(b); it.state='done'; it.fmt=o.fmt;
    }).catch(function(e){
      it.state='err'; it.err=/Failed to fetch|NetworkError/i.test(e.message)?'엔진에 연결하지 못했어요. 엔진이 켜져 있는지 확인하세요.':e.message;
      if(/연결하지/.test(it.err)) checkEngine();
    }).then(function(){ draw(); next(); });
  })();
}

function outName(it){ return it.file.name.replace(/\.[^.]+$/,'')+'_누끼.'+(it.fmt==='jpg'?'jpg':'png'); }
function saveOne(it){ var a=document.createElement('a'); a.href=it.url; a.download=outName(it); document.body.appendChild(a); a.click(); a.remove(); }
function saveZip(){
  var done=items.filter(function(x){ return x.state==='done'; });
  if(!done.length) return;
  if(!window.JSZip){ done.forEach(saveOne); return; }
  var z=new JSZip(), used={};
  done.forEach(function(it){ var nm=outName(it); if(used[nm]){ nm=nm.replace(/(\.\w+)$/,'_'+(++used[nm])+'$1'); } else used[nm]=1; z.file(nm,it.out); });
  $('nkStatus').textContent='ZIP 만드는 중…';
  z.generateAsync({type:'blob'}).then(function(b){
    var a=document.createElement('a'); a.href=URL.createObjectURL(b); a.download='자동누끼_'+new Date().toISOString().slice(0,10)+'.zip';
    document.body.appendChild(a); a.click(); a.remove(); $('nkStatus').textContent=done.length+'장 ZIP 저장';
  });
}

/* ---------- 화면 ---------- */
function draw(){
  var box=$('nkList');
  if(!items.length){ box.innerHTML=''; $('nkCount').textContent=''; return; }
  $('nkCount').textContent=items.length+'장';
  box.innerHTML=items.map(function(it){
    var right;
    if(it.state==='done') right='<img src="'+it.url+'" alt="누끼 결과">';
    else if(it.state==='run') right='<span class="nk-ph">처리 중…</span>';
    else if(it.state==='err') right='<span class="nk-ph bad">'+esc(it.err)+'</span>';
    else right='<span class="nk-ph">대기</span>';
    var meta=it.state==='done'&&it.info?(it.info.total_sec+'초'+(it.info.removed_parts?' · 떨어진 조각 '+it.info.removed_parts+'개 뺌':'')+(it.info.filled_holes?' · 구멍 '+it.info.filled_holes+'곳 메움':'')):'';
    return '<figure class="nk-item" data-id="'+it.id+'">'+
      '<div class="nk-pair"><div class="nk-src"><img src="'+it.src+'" alt="원본"></div><div class="nk-out">'+right+'</div></div>'+
      '<figcaption><span class="nm" title="'+esc(it.file.name)+'">'+esc(it.file.name)+'</span><span class="hint">'+esc(meta)+'</span>'+
      (it.state==='done'?'<button type="button" class="btn btn-out btn-sm" data-a="save">받기</button>':'')+
      (it.state!=='run'?'<button type="button" class="btn btn-out btn-sm" data-a="del" aria-label="'+esc(it.file.name)+' 빼기">빼기</button>':'')+
      '</figcaption></figure>';
  }).join('');
}

function setView(v){
  $('nkList').dataset.bg=v;
  [].forEach.call(document.querySelectorAll('#nkView button'),function(b){ var on=b.dataset.v===v; b.classList.toggle('on',on); b.setAttribute('aria-pressed',on?'true':'false'); });
}

function init(){
  if(!$('tabNukki')) return;
  $('tabNukki').addEventListener('click',function(){ showNukki(true); });
  ['tabNew','tabSeason','tabColor'].forEach(function(id){ var b=$(id); if(b) b.addEventListener('click',function(){ showNukki(false); }); });
  var drop=$('nkDrop'), inp=$('nkFile');
  drop.addEventListener('click',function(){ inp.click(); });
  drop.addEventListener('keydown',function(e){ if(e.key==='Enter'||e.key===' '){ e.preventDefault(); inp.click(); } });
  inp.addEventListener('change',function(){ addFiles(inp.files); inp.value=''; });
  ['dragenter','dragover'].forEach(function(ev){ drop.addEventListener(ev,function(e){ e.preventDefault(); drop.classList.add('on'); }); });
  ['dragleave','drop'].forEach(function(ev){ drop.addEventListener(ev,function(e){ e.preventDefault(); drop.classList.remove('on'); }); });
  drop.addEventListener('drop',function(e){ addFiles(e.dataTransfer.files); });
  $('nkRun').addEventListener('click',runAll);
  $('nkZip').addEventListener('click',saveZip);
  $('nkClear').addEventListener('click',function(){ items.forEach(function(x){ URL.revokeObjectURL(x.src); if(x.url) URL.revokeObjectURL(x.url); }); items=[]; draw(); syncBtns(); $('nkStatus').textContent=''; });
  $('nkRecheck').addEventListener('click',checkEngine);
  ['nkBg','nkSquare','nkKeep','nkMargin','nkTrim'].forEach(function(id){ $(id).addEventListener('change',function(){
    /* 설정을 바꾸면 이미 만든 결과도 다시 만들 수 있게 대기로 돌린다 */
    items.forEach(function(x){ if(x.state==='done') x.state='wait'; }); draw(); syncBtns();
  }); });
  $('nkList').addEventListener('click',function(e){
    var b=e.target.closest('button[data-a]'); if(!b) return;
    var id=b.closest('.nk-item').dataset.id, it=items.filter(function(x){ return x.id===id; })[0]; if(!it) return;
    if(b.dataset.a==='save') saveOne(it);
    if(b.dataset.a==='del'){ URL.revokeObjectURL(it.src); if(it.url) URL.revokeObjectURL(it.url); items=items.filter(function(x){ return x!==it; }); draw(); syncBtns(); }
  });
  $('nkView').addEventListener('click',function(e){ var b=e.target.closest('button[data-v]'); if(b) setView(b.dataset.v); });
  setView('check'); syncBtns();
  var last=''; try{ last=sessionStorage.getItem('photoAutoTab')||''; }catch(e){}
  if(last==='nukki') showNukki(true);
}
if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',init); else init();
})();
