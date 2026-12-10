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
  /* 한 번에 올린 사진은 파일명 순서로 정렬해서 뒤에 붙인다(그 뒤 순서는 화면에서 끌어서 바꿈) */
  var fs=[].slice.call(list).filter(function(f){ return /^image\//.test(f.type) || /\.(jpe?g|png|webp|bmp|tiff?)$/i.test(f.name); });
  fs.sort(function(a,b){ return a.name.localeCompare(b.name,'ko',{numeric:true,sensitivity:'base'}); });
  fs.forEach(function(f){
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
  $('nkSend').disabled=busy||!items.some(function(x){ return x.state==='done'; });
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

/* ---------- 상세페이지 만들기로 보내기 ----------
   누끼 결과를 지금 목록 순서 그대로 상세페이지 만들기 ② 사진 칸(state.photos)에 넣는다.
   파일명은 원본 이름(확장자만 결과에 맞춤). 파일명 정렬은 하지 않는다 — 화면에서 정한 순서가 우선. */
function sendToDetail(){
  if(busy) return;
  var done=items.filter(function(x){ return x.state==='done'; });
  if(!done.length) return;
  var PA=window.PhotoAuto;
  if(!PA||typeof PA.setPhotos!=='function'){ alert('상세페이지 만들기 화면을 찾지 못했어요. 새로고침 후 다시 해 주세요.'); return; }
  var skip=items.length-done.length, ask=[], had=PA.photoCount();
  if(had) ask.push('상세페이지 만들기에 이미 있는 사진 '+had+'장은 지우고 누끼 사진 '+done.length+'장으로 바꿉니다.');
  if(skip) ask.push('누끼가 안 끝난 사진 '+skip+'장은 빼고 보냅니다.');
  if(ask.length && !confirm(ask.join('\n')+'\n\n계속할까요?')) return;
  var now=Date.now();
  PA.setPhotos(done.map(function(it,i){
    var ext=it.fmt==='jpg'?'jpg':'png', nm=it.file.name.replace(/\.[^.]+$/,'')+'.'+ext;
    return new File([it.out],nm,{type:it.out.type||(ext==='jpg'?'image/jpeg':'image/png'),lastModified:now+i});
  }));
  $('tabNew').click();
  var tgt=$('photos'); if(tgt&&tgt.scrollIntoView) tgt.scrollIntoView({behavior:'smooth',block:'center'});
  $('nkStatus').textContent='상세페이지 만들기로 '+done.length+'장 보냄';
}

function move(it,to){
  var from=items.indexOf(it); if(from<0) return;
  to=Math.max(0,Math.min(items.length-1,to)); if(to===from) return;
  items.splice(from,1); items.splice(to,0,it); draw();
}

/* ---------- 화면 ---------- */
function draw(){
  var box=$('nkList');
  $('nkOrderHint').style.display=items.length>1?'':'none';
  if(!items.length){ box.innerHTML=''; $('nkCount').textContent=''; return; }
  $('nkCount').textContent=items.length+'장';
  box.innerHTML=items.map(function(it,i){
    var right;
    if(it.state==='done') right='<img src="'+it.url+'" alt="누끼 결과">';
    else if(it.state==='run') right='<span class="nk-ph">처리 중…</span>';
    else if(it.state==='err') right='<span class="nk-ph bad">'+esc(it.err)+'</span>';
    else right='<span class="nk-ph">대기</span>';
    var meta=it.state==='done'&&it.info?(it.info.total_sec+'초'+(it.info.removed_parts?' · 떨어진 조각 '+it.info.removed_parts+'개 뺌':'')+(it.info.filled_holes?' · 구멍 '+it.info.filled_holes+'곳 메움':'')):'';
    return '<figure class="nk-item" data-id="'+it.id+'">'+
      '<div class="nk-pair"><div class="nk-src"><img src="'+it.src+'" alt="원본" draggable="false"></div><div class="nk-out">'+right.replace('<img ','<img draggable="false" ')+'</div></div>'+
      '<figcaption><span class="nk-no">'+(i+1)+'</span>'+(i===0?'<span class="nk-main">메인</span>':'')+
      '<span class="nm" title="'+esc(it.file.name)+'">'+esc(it.file.name)+'</span><span class="hint">'+esc(meta)+'</span>'+
      '<button type="button" class="btn btn-out btn-sm nk-mv" data-a="left" title="앞으로" aria-label="'+esc(it.file.name)+' 앞으로"'+(i===0?' disabled':'')+'>◀</button>'+
      '<button type="button" class="btn btn-out btn-sm nk-mv" data-a="right" title="뒤로" aria-label="'+esc(it.file.name)+' 뒤로"'+(i===items.length-1?' disabled':'')+'>▶</button>'+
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
    if(b.dataset.a==='left') move(it,items.indexOf(it)-1);
    if(b.dataset.a==='right') move(it,items.indexOf(it)+1);
    if(b.dataset.a==='del'){ URL.revokeObjectURL(it.src); if(it.url) URL.revokeObjectURL(it.url); items=items.filter(function(x){ return x!==it; }); draw(); syncBtns(); }
  });
  /* 끌어서 순서 바꾸기(마우스·터치 공통): 놓는 사진의 왼쪽 절반이면 그 앞, 오른쪽 절반이면 그 뒤로 */
  var list=$('nkList'), drag=null;
  function clearMarks(){ [].forEach.call(list.querySelectorAll('.tgt-l,.tgt-r'),function(el){ el.classList.remove('tgt-l','tgt-r'); }); }
  function target(e){
    var el=document.elementFromPoint(e.clientX,e.clientY), fig=el&&el.closest&&el.closest('#nkList .nk-item');
    if(!fig||fig.dataset.id===drag.id) return null;
    var r=fig.getBoundingClientRect(); return {fig:fig,after:e.clientX>r.left+r.width/2};
  }
  list.addEventListener('pointerdown',function(e){
    if(e.button!==0||e.target.closest('button')) return;
    var fig=e.target.closest('.nk-item'); if(!fig||items.length<2) return;
    drag={id:fig.dataset.id,fig:fig,x:e.clientX,y:e.clientY,on:false,pid:e.pointerId};
  });
  document.addEventListener('pointermove',function(e){
    if(!drag||e.pointerId!==drag.pid) return;
    if(!drag.on){ if(Math.abs(e.clientX-drag.x)+Math.abs(e.clientY-drag.y)<8) return; drag.on=true; drag.fig.classList.add('drag'); document.body.style.userSelect='none'; }
    e.preventDefault(); clearMarks(); var t=target(e); if(t) t.fig.classList.add(t.after?'tgt-r':'tgt-l');
  });
  function endDrag(e,cancel){
    if(!drag||e.pointerId!==drag.pid) return;
    var d=drag; drag=null; clearMarks(); d.fig.classList.remove('drag'); document.body.style.userSelect='';
    if(!d.on||cancel) return;
    var t=null; drag=d; t=target(e); drag=null; if(!t) return;
    var it=items.filter(function(x){ return x.id===d.id; })[0], tgt=items.filter(function(x){ return x.id===t.fig.dataset.id; })[0];
    if(!it||!tgt) return;
    items.splice(items.indexOf(it),1); items.splice(items.indexOf(tgt)+(t.after?1:0),0,it); draw();
  }
  document.addEventListener('pointerup',function(e){ endDrag(e,false); });
  document.addEventListener('pointercancel',function(e){ endDrag(e,true); });
  $('nkSend').addEventListener('click',sendToDetail);
  $('nkView').addEventListener('click',function(e){ var b=e.target.closest('button[data-v]'); if(b) setView(b.dataset.v); });
  setView('check'); syncBtns();
  var last=''; try{ last=sessionStorage.getItem('photoAutoTab')||''; }catch(e){}
  if(last==='nukki') showNukki(true);
}
if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',init); else init();
})();
