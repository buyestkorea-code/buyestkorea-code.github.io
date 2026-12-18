/* 내 업무 대시보드 화면. 데이터는 문서(type, k, data) 단위로 toolkit_mydash_api.php 에 저장한다.
   사용자가 적은 값은 전부 textContent/value 로만 넣는다(innerHTML 금지). */
(function(){
  var API = 'https://buyest.co.kr/toolkit_mydash_api.php';
  var CAL_API = 'https://buyest.co.kr/toolkit_dashboard_api.php';
  var $ = function(id){ return document.getElementById(id); };
  function jget(k){ try{ return JSON.parse(localStorage.getItem(k)); }catch(e){ return null; } }
  var AUTH = jget('buyest.dash.auth');
  window.addEventListener('storage', function(e){
    if(e.key === 'buyest.dash.auth'){ var a = jget('buyest.dash.auth'); if(!a || !AUTH || a.id !== AUTH.id) location.reload(); }
  });
  if(!AUTH || !AUTH.id){ $('grid').textContent = '로그인한 뒤에 쓸 수 있어요. 메인 대시보드에서 로그인해 주세요.'; $('tabs').hidden = true; return; }

  var QKEY = 'buyest.mydash.queue.' + AUTH.id;   // 아직 서버에 못 보낸 변경(새로고침해도 남는다)
  var docs = {}, revs = {}, changes = 0, tab = 'today', editing = false, sending = null, timer, loaded = false;
  var today = MD.kstToday(), events = [];
  var WK = ['일','월','화','수','목','금','토'];
  var KINDS = { check:'업무 체크', kanban:'진행 업무', journal:'업무일지', table:'나만의 표', memo:'메모', periodic:'주간·월간 업무', links:'링크·도구', schedule:'오늘 일정' };

  /* ---------- 작은 도구 ---------- */
  function h(tag, attrs){
    var el = document.createElement(tag);
    for(var k in attrs || {}){
      var v = attrs[k];
      if(v == null || v === false) continue;
      if(k.slice(0,2) === 'on') el.addEventListener(k.slice(2), v);
      else if(k === 'class') el.className = v;
      else if(k === 'value' || k === 'checked' || k === 'hidden') el[k] = v;
      else el.setAttribute(k, v === true ? '' : v);
    }
    for(var i = 2; i < arguments.length; i++) [].concat(arguments[i]).forEach(function(c){
      if(c != null && c !== false) el.appendChild(typeof c === 'object' ? c : document.createTextNode(String(c)));
    });
    return el;
  }
  function uid(p){ return p + Date.now().toString(36) + Math.random().toString(36).slice(2,6); }
  function status(msg, bad){ $('status').textContent = msg; $('status').className = 'status' + (bad ? ' bad' : ''); }
  function list(type){
    return Object.keys(docs).map(function(k){ return docs[k]; })
      .filter(function(d){ return d.type === type; })
      .map(function(d){ return Object.assign({ id:d.k }, d.data); })
      .sort(function(a,b){ return (a.order || 0) - (b.order || 0) || (a.id < b.id ? -1 : 1); });
  }
  function get(type, k){ var d = docs[type + '/' + k]; return d ? d.data : null; }

  /* ---------- 저장 ----------
     대기열은 localStorage 가 원본(같은 PC의 다른 탭과 함께 쓴다). base = 내가 마지막으로 본 서버 버전. */
  function queued(){ return jget(QKEY) || []; }
  function setQueue(q){ localStorage.setItem(QKEY, JSON.stringify(q)); }
  function enqueue(op){
    var key = op.type + '/' + op.k, q = queued(), old = q.filter(function(x){ return x.type + '/' + x.k === key; })[0];
    op.id = uid('q'); op.base = old ? old.base : (revs[key] || 0);
    q = q.filter(function(x){ return x !== old; }); q.push(op); setQueue(q);
    changes++;
    clearTimeout(timer); timer = setTimeout(flush, 600);
  }
  function put(type, k, data){
    var clean = Object.assign({}, data); delete clean.id;
    docs[type + '/' + k] = { type:type, k:k, data:clean };
    enqueue({ op:'put', type:type, k:k, data:clean });
  }
  function del(type, k){ delete docs[type + '/' + k]; enqueue({ op:'del', type:type, k:k }); }

  function call(url, body){
    body.user = AUTH.id; body.pass = AUTH.pass;
    return fetch(url, { method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify(body) })
      .then(function(r){ if(!r.ok) throw new Error('HTTP ' + r.status); return r.json(); });
  }
  function retry(msg){ status(msg + ' (이 PC에는 보관됨, 10초 뒤 다시 저장합니다)', true); clearTimeout(timer); timer = setTimeout(flush, 10000); }
  function flush(){
    if(sending) return sending;
    var batch = queued().slice(0, 100);
    if(!batch.length) return Promise.resolve();
    status('저장 중…');
    sending = call(API, { action:'sync', ops:batch }).then(function(res){
      sending = null;
      var sent = {}; batch.forEach(function(o){ sent[o.id] = 1; });
      if(!res.ok){
        if(!res.permanent || !batch[res.index]){ retry('저장 실패: ' + res.error); return; }
        // 다시 보내도 거절될 항목만 따로 옮겨 두고 나머지는 계속 저장한다
        var bad = batch[res.index];
        localStorage.setItem(QKEY + '.rejected', JSON.stringify((jget(QKEY + '.rejected') || []).concat(bad).slice(-20)));
        setQueue(queued().filter(function(o){ return o.id !== bad.id; }));
        status('저장하지 못한 항목이 있어요: ' + res.error, true);
        return flush();
      }
      Object.assign(revs, res.revs);
      var rest = queued().filter(function(o){ return !sent[o.id]; });
      rest.forEach(function(o){ var r = res.revs[o.type + '/' + o.k]; if(r) o.base = r; });   // 보내는 사이에 또 고친 것
      setQueue(rest);
      if(res.conflicts.length) return keepConflicts(batch, res.conflicts);
      status('저장됨');
      if(rest.length) return flush();
    }).catch(function(){ sending = null; retry('서버에 연결되지 않아 이 PC에만 있어요'); });
    return sending;
  }
  // 다른 기기에서 먼저 바뀐 항목: 서버 것을 쓰고, 직접 적은 글은 '충돌 사본' 메모로 남긴다
  function keepConflicts(batch, conflicts){
    var lost = batch.filter(function(o){ return o.op === 'put' && conflicts.indexOf(o.type + '/' + o.k) > -1; });
    lost.forEach(function(o){
      var v = o.data || {}, text = o.type === 'memo' ? v.text : o.type === 'journal' ? [v.note, v.next].filter(Boolean).join('\n') : null;
      if(o.type === 'memo' || text) put('memo', uid('m'), { title:'(충돌 사본) ' + (v.title || '업무일지'), text:text || '', at:Date.now() });
    });
    if(lost.some(function(o){ return o.type !== 'day'; })) status('다른 기기에서 먼저 고친 내용이 있어 새로 불러왔어요. 적으신 글은 "충돌 사본" 메모에 있어요.', true);
    setTimeout(load, 0);
  }

  /* ---------- 처음 만드는 구성 ---------- */
  var DEFAULT_BLOCKS = [
    { id:'b-check', kind:'check', title:'오늘의 업무 체크', w:3, order:1, groups:[{id:'g1',name:'출근 직후'},{id:'g2',name:'오전'},{id:'g3',name:'오후'},{id:'g4',name:'마감 전'}] },
    { id:'b-kanban', kind:'kanban', title:'진행 중인 업무', w:2, order:2, stages:[{id:'s1',name:'대기'},{id:'s2',name:'진행'},{id:'s3',name:'완료'}] },
    { id:'b-journal', kind:'journal', title:'오늘 업무일지', w:1, order:3, fields:[{id:'f1',name:'처리 건수',unit:'건',goal:''}] },
    { id:'b-periodic', kind:'periodic', title:'주간·월간 업무', w:1, order:4 },
    { id:'b-memo', kind:'memo', title:'개인 메모', w:1, order:5 },
    { id:'b-schedule', kind:'schedule', title:'오늘 일정', w:1, order:6 }
  ];
  function seed(){ DEFAULT_BLOCKS.forEach(function(b){ put('block', b.id, b); }); }

  /* ---------- 업무 계산 ---------- */
  function checksMap(){ var m = {}; list('check').forEach(function(c){ m[c.id] = c; }); return m; }
  function vacations(){ return ((get('setting','main') || {}).vacations) || []; }
  function liveItems(){
    var ok = {}; list('block').forEach(function(b){ if(b.kind === 'check') ok[b.id] = 1; });
    return list('item').filter(function(i){ return ok[i.block]; });
  }
  function todays(){
    var cm = checksMap(), vc = vacations();
    return liveItems().map(function(i){ return { item:i, st:MD.todayState(i, today, cm, vc) }; }).filter(function(x){ return x.st.show; });
  }
  // 날짜별 결과를 따로 남겨, 업무를 고치거나 지워도 지난 기록이 바뀌지 않게 한다
  function snapshot(){
    if(!loaded) return;
    var t = todays(), snap = { done:t.filter(function(x){ return x.st.done; }).length, total:t.length,
      items:t.map(function(x){ return { t:x.item.title, d:x.st.done }; }) };
    if(JSON.stringify(snap) !== JSON.stringify(get('day', today))) put('day', today, snap);
    localStorage.setItem('buyest.mydash.summary', JSON.stringify({ user:AUTH.id, date:today, done:snap.done, total:snap.total,
      late:t.filter(function(x){ return x.st.late; }).length }));
  }
  function backfill(){
    var cm = checksMap(), vc = vacations(), items = liveItems();
    for(var i = 1; i <= 30; i++){
      var day = MD.add(today, -i);
      if(get('day', day)) continue;
      var due = items.filter(function(it){ return MD.isDue(it, day, vc); });
      if(!due.length) continue;
      var rows = due.map(function(it){ var c = cm[it.id + ':' + day]; return { t:it.title, d:!!(c && c.done) }; });
      put('day', day, { done:rows.filter(function(r){ return r.d; }).length, total:rows.length, items:rows });
    }
  }
  function setCheck(item, patch){
    var k = item.id + ':' + today, c = Object.assign({ done:false }, get('check', k), patch);
    if('done' in patch) c.at = patch.done ? new Date().toLocaleTimeString('ko-KR', {hour:'2-digit', minute:'2-digit', hour12:false}) : '';
    put('check', k, c); render();
  }

  /* ---------- 입력 창 ---------- */
  // fields: {key,label,type:'text'|'textarea'|'select'|'days'|'check'|'number'|'date'|'time', options:[[값,이름]], value}
  function form(title, fields, onSave, onDelete){
    var f = $('dlgForm'), dlg = $('dlg'), ctl = {};
    f.textContent = '';
    f.appendChild(h('h3', null, title));
    fields.forEach(function(x){
      var el;
      if(x.type === 'textarea') el = h('textarea', { rows:x.rows || 4, maxlength:5000, value:x.value || '' });
      else if(x.type === 'select'){ el = h('select', null, x.options.map(function(o){ return h('option', { value:o[0] }, o[1]); })); el.value = x.value == null ? x.options[0][0] : x.value; }
      else if(x.type === 'check') el = h('input', { type:'checkbox', checked:!!x.value });
      else if(x.type === 'days'){
        var boxes = WK.map(function(n, i){ return h('input', { type:'checkbox', checked:(x.value || []).indexOf(i) > -1 }); });
        ctl[x.key] = function(){ return boxes.map(function(b, i){ return b.checked ? i : -1; }).filter(function(i){ return i >= 0; }); };
        f.appendChild(h('div', { class:'days' }, x.label, boxes.map(function(b, i){ return h('label', null, b, WK[i]); })));
        return;
      }
      else el = h('input', { type:x.type || 'text', maxlength:200, value:x.value == null ? '' : x.value });
      ctl[x.key] = function(){ return el.type === 'checkbox' ? el.checked : el.value.trim(); };
      f.appendChild(h('label', null, x.label, el));
    });
    f.appendChild(h('div', { class:'actions' },
      onDelete ? h('button', { type:'button', class:'danger', onclick:function(){ dlg.close(); onDelete(); render(); } }, '삭제') : null,
      h('button', { type:'button', onclick:function(){ dlg.close(); } }, '취소'),
      h('button', { type:'submit', class:'primary' }, '저장')));
    f.onsubmit = function(e){
      e.preventDefault();
      var v = {}; Object.keys(ctl).forEach(function(k){ v[k] = ctl[k](); });
      dlg.close(); onSave(v); render();
    };
    dlg.showModal();
  }
  function ask(title, label, value, onSave, onDelete){
    form(title, [{ key:'v', label:label, value:value }], function(v){ if(v.v) onSave(v.v); }, onDelete);
  }
  function move(arr, i, d, save){
    var j = i + d; if(j < 0 || j >= arr.length) return;
    var x = arr[i]; arr[i] = arr[j]; arr[j] = x; save(arr); render();
  }
  function reorder(type, arr){ arr.forEach(function(d, i){ if(d.order !== i) put(type, d.id, Object.assign(d, { order:i })); }); }
  var drag = null;
  function draggable(el, payload){
    el.setAttribute('draggable', 'true');
    el.addEventListener('dragstart', function(e){ e.stopPropagation(); drag = payload; e.dataTransfer.setData('text', ''); });
  }
  function dropzone(el, kind, onDrop){
    el.addEventListener('dragover', function(e){ if(drag && drag.kind === kind) e.preventDefault(); });
    el.addEventListener('drop', function(e){
      if(!drag || drag.kind !== kind) return;
      e.preventDefault(); e.stopPropagation(); var d = drag; drag = null; onDrop(d); render();
    });
  }

  /* ---------- 업무 항목 ---------- */
  var REPS = [['daily','매일'],['weekly','요일 선택'],['monthly','매월 며칠'],['last','매월 말일'],['once','한 번만']];
  function repText(i){
    if(i.rep === 'weekly') return (i.days || []).map(function(d){ return WK[d]; }).join('·');
    if(i.rep === 'monthly') return '매월 ' + i.dom + '일';
    if(i.rep === 'last') return '매월 말일';
    if(i.rep === 'once') return (i.date || i.created).slice(5).replace('-', '/');
    return '매일';
  }
  function toolNames(){
    try{ return [].map.call(parent.document.querySelectorAll('button.nav-item[data-nav]'), function(b){
      return [b.getAttribute('data-nav'), (b.querySelector('.label') || b).textContent.trim()]; }); }
    catch(e){ return []; }
  }
  function openTool(nav){
    try{ var b = parent.document.querySelector('button.nav-item[data-nav="' + CSS.escape(nav) + '"]'); if(b) b.click(); }catch(e){}
  }
  function editItem(block, item){
    var fields = list('block').filter(function(b){ return b.kind === 'journal'; })
      .reduce(function(a, b){ return a.concat((b.fields || []).map(function(f){ return [f.id, f.name]; })); }, []);
    var it = item || { rep:'daily', group:block.groups[0].id };
    form(item ? '업무 수정' : '업무 추가', [
      { key:'title', label:'업무 이름', value:it.title },
      { key:'group', label:'묶음', type:'select', value:it.group, options:block.groups.map(function(g){ return [g.id, g.name]; }) },
      { key:'rep', label:'반복', type:'select', value:it.rep, options:REPS },
      { key:'days', label:'요일(요일 선택일 때)', type:'days', value:it.days },
      { key:'dom', label:'날짜(매월 며칠일 때)', type:'number', value:it.dom },
      { key:'date', label:'날짜(한 번만일 때)', type:'date', value:it.date || today },
      { key:'weekend', label:'매일 업무를 주말에도', type:'check', value:it.weekend },
      { key:'time', label:'시간(선택)', type:'time', value:it.time },
      { key:'tool', label:'바로 열 도구(선택)', type:'select', value:it.tool || '', options:[['','없음']].concat(toolNames()) },
      { key:'qty', label:'수량을 업무일지에 합산(선택)', type:'select', value:it.qty || '', options:[['','수량 칸 없음']].concat(fields) },
      { key:'subs', label:'하위 체크(한 줄에 하나)', type:'textarea', rows:3, value:(it.subs || []).join('\n') },
      { key:'how', label:'방법 메모', type:'textarea', value:it.how }
    ], function(v){
      if(!v.title) return;
      v.subs = v.subs.split('\n').map(function(s){ return s.trim(); }).filter(Boolean);
      var id = item ? item.id : uid('i');
      put('item', id, Object.assign({ block:block.id, created:today, order:list('item').length }, item, v));
    }, item && function(){ del('item', item.id); });
  }

  function itemRow(x, block){
    var it = x.item, st = x.st, c = st.check || {};
    var why = st.late ? (st.late === MD.add(today,-1) ? '어제 밀림' : st.late.slice(5).replace('-','/') + '부터 밀림') : '';
    var box = h('input', { type:'checkbox', checked:st.done, 'aria-label':it.title, onchange:function(){ setCheck(it, { done:this.checked }); } });
    var row = h('div', { class:'it' + (st.done ? ' done' : '') + (st.late ? ' late' : '') }, box,
      h('div', { class:'body' },
        h('div', { class:'t' }, it.title),
        h('p', { class:'muted' }, why ? h('span', { class:'why' }, why + ' · ') : null, repText(it),
          it.time ? ' · ' + it.time : '', c.at ? ' · ' + c.at + ' 체크' : '',
          it.tool ? [' · ', h('button', { class:'link', onclick:function(){ openTool(it.tool); } }, '도구 열기')] : null),
        it.how ? h('details', null, h('summary', { class:'muted' }, '방법'), h('p', { class:'muted', style:'white-space:pre-wrap' }, it.how)) : null,
        (it.subs || []).length ? h('div', { class:'subs' }, it.subs.map(function(s){
          return h('label', null, h('input', { type:'checkbox', checked:!!(c.subs || {})[s], onchange:function(){
            var subs = Object.assign({}, c.subs); subs[s] = this.checked; setCheck(it, { subs:subs }); } }), s);
        })) : null),
      it.qty ? h('input', { class:'qty', type:'number', min:0, value:c.qty == null ? '' : c.qty, 'aria-label':it.title + ' 수량',
        onchange:function(){ setCheck(it, { qty:this.value === '' ? null : Number(this.value) }); } }) : null,
      h('button', { class:'mini', 'aria-label':it.title + ' 수정', onclick:function(){ editItem(block, it); } }, '수정'));
    draggable(row, { kind:'item', id:it.id });
    dropzone(row, 'item', function(d){ placeItem(d.id, block, it.group, it.id); });
    return row;
  }
  function placeItem(id, block, group, beforeId){
    var all = list('item'), moved = all.filter(function(i){ return i.id === id; })[0];
    if(!moved || moved.id === beforeId) return;
    all.splice(all.indexOf(moved), 1);
    moved = Object.assign({}, moved, { block:block.id, group:group, order:-1 });
    var at = beforeId ? all.map(function(i){ return i.id; }).indexOf(beforeId) : all.length;
    all.splice(at, 0, moved); reorder('item', all);
  }

  /* ---------- 블록별 내용 ---------- */
  var render_ = {
    check:function(b, body){
      var rows = todays().filter(function(x){ return x.item.block === b.id; });
      body.appendChild(h('div', { class:'cols' }, b.groups.map(function(g, gi){
        var mine = rows.filter(function(x){ return x.item.group === g.id || (gi === 0 && !b.groups.some(function(q){ return q.id === x.item.group; })); });
        var col = h('div', { class:'col' },
          h('div', { class:'ch' }, h('h4', null, g.name), h('h4', null, mine.filter(function(x){ return x.st.done; }).length + '/' + mine.length)),
          editing ? h('div', { class:'tools' },
            h('button', { onclick:function(){ ask('묶음 이름', '이름', g.name, function(v){ g.name = v; put('block', b.id, b); }); } }, '이름'),
            h('button', { 'aria-label':'앞으로', onclick:function(){ move(b.groups, gi, -1, function(){ put('block', b.id, b); }); } }, '◀'),
            h('button', { 'aria-label':'뒤로', onclick:function(){ move(b.groups, gi, 1, function(){ put('block', b.id, b); }); } }, '▶'),
            b.groups.length > 1 ? h('button', { onclick:function(){ b.groups.splice(gi, 1); put('block', b.id, b); render(); } }, '묶음 삭제') : null) : null,
          mine.map(function(x){ return itemRow(x, b); }),
          mine.length ? null : h('p', { class:'empty' }, '오늘 할 업무가 없어요.'));
        dropzone(col, 'item', function(d){ placeItem(d.id, b, g.id, null); });
        return col;
      })));
      body.appendChild(h('button', { class:'add', onclick:function(){ editItem(b); } }, '+ 업무 추가'));
      var hidden = list('item').filter(function(i){ return i.block === b.id && !rows.some(function(x){ return x.item.id === i.id; }); });
      if(hidden.length) body.appendChild(h('details', null, h('summary', { class:'muted' }, '오늘 해당 없는 업무 ' + hidden.length + '개'),
        hidden.map(function(i){ return h('div', { class:'row' }, h('span', null, i.title + ' · ' + repText(i)),
          h('button', { class:'mini', onclick:function(){ editItem(b, i); } }, '수정')); })));
      if(editing) body.appendChild(h('button', { class:'add', onclick:function(){ ask('묶음 추가', '이름', '', function(v){ b.groups.push({ id:uid('g'), name:v }); put('block', b.id, b); }); } }, '+ 묶음 추가'));
    },
    kanban:function(b, body){
      var tasks = list('task').filter(function(t){ return t.block === b.id; });
      function edit(t){
        form(t.id ? '업무 수정' : '새 업무', [
          { key:'title', label:'업무', value:t.title },
          { key:'stage', label:'단계', type:'select', value:t.stage, options:b.stages.map(function(s){ return [s.id, s.name]; }) },
          { key:'due', label:'기한(선택)', type:'date', value:t.due },
          { key:'note', label:'메모', type:'textarea', value:t.note }
        ], function(v){ if(v.title) put('task', t.id || uid('t'), Object.assign({ block:b.id }, t, v)); },
          t.id ? function(){ del('task', t.id); } : null);
      }
      body.appendChild(h('div', { class:'kb' }, b.stages.map(function(s, si){
        var mine = tasks.filter(function(t){ return t.stage === s.id || (si === 0 && !b.stages.some(function(q){ return q.id === t.stage; })); });
        var col = h('div', null,
          h('div', { class:'card-h' }, h('h4', null, s.name + ' ' + mine.length),
            editing ? h('span', null,
              h('button', { class:'mini', onclick:function(){ ask('단계 이름', '이름', s.name, function(v){ s.name = v; put('block', b.id, b); }); } }, '이름'),
              b.stages.length > 1 ? h('button', { class:'mini', onclick:function(){ b.stages.splice(si, 1); put('block', b.id, b); render(); } }, '삭제') : null) : null),
          mine.map(function(t){
            var el = h('div', { class:'tk', tabindex:0, role:'button', onclick:function(){ edit(t); }, onkeydown:function(e){ if(e.key === 'Enter') edit(t); } },
              t.title, t.due ? h('p', { class:'muted' }, '기한 ' + t.due.slice(5).replace('-','/')) : null);
            draggable(el, { kind:'task', id:t.id }); return el;
          }),
          h('button', { class:'add', onclick:function(){ edit({ stage:s.id }); } }, '+ 새 업무'));
        dropzone(col, 'task', function(d){ var t = get('task', d.id); if(t) put('task', d.id, Object.assign({}, t, { stage:s.id })); });
        return col;
      })));
      if(editing) body.appendChild(h('button', { class:'add', onclick:function(){ ask('단계 추가', '이름', '', function(v){ b.stages.push({ id:uid('s'), name:v }); put('block', b.id, b); }); } }, '+ 단계 추가'));
    },
    journal:function(b, body){
      var k = b.id + ':' + today, j = get('journal', k) || { values:{}, note:'', next:'' };
      function save(patch){ j = Object.assign({}, j, patch); put('journal', k, j); }
      var sums = {}, cm = checksMap();
      liveItems().forEach(function(i){ var c = cm[i.id + ':' + today]; if(i.qty && c && c.qty != null) sums[i.qty] = (sums[i.qty] || 0) + c.qty; });
      function value(f){ return j.values[f.id] != null ? j.values[f.id] : (sums[f.id] != null ? sums[f.id] : ''); }
      (b.fields || []).forEach(function(f, i){
        body.appendChild(h('div', { class:'row' }, h('span', null, f.name, f.goal ? h('span', { class:'muted' }, ' 목표 ' + f.goal) : null),
          h('span', null, h('input', { class:'qty', type:'number', min:0, value:value(f), 'aria-label':f.name, onchange:function(){
            var vals = Object.assign({}, j.values); if(this.value === '') delete vals[f.id]; else vals[f.id] = Number(this.value); save({ values:vals }); } }),
            ' ' + (f.unit || ''),
            editing ? h('button', { class:'mini', onclick:function(){ editField(f, i); } }, '수정') : null)));
      });
      function editField(f, i){
        form(f ? '일지 항목 수정' : '일지 항목 추가', [
          { key:'name', label:'이름', value:f && f.name }, { key:'unit', label:'단위', value:f ? f.unit : '건' }, { key:'goal', label:'하루 목표(선택)', type:'number', value:f && f.goal }
        ], function(v){ if(!v.name) return; if(f) Object.assign(f, v); else b.fields.push(Object.assign({ id:uid('f') }, v)); put('block', b.id, b); },
          f ? function(){ b.fields.splice(i, 1); put('block', b.id, b); } : null);
      }
      if(editing) body.appendChild(h('button', { class:'add', onclick:function(){ editField(null); } }, '+ 일지 항목'));
      body.appendChild(h('textarea', { rows:2, maxlength:3000, placeholder:'특이사항', value:j.note, onchange:function(){ save({ note:this.value }); } }));
      body.appendChild(h('textarea', { rows:2, maxlength:3000, placeholder:'내일 할 일', value:j.next, onchange:function(){ save({ next:this.value }); } }));
      body.appendChild(h('button', { class:'add', onclick:function(){
        var t = [today + ' ' + AUTH.id + ' 업무일지'].concat((b.fields || []).map(function(f){ return '- ' + f.name + ': ' + (value(f) === '' ? 0 : value(f)) + (f.unit || ''); }));
        var done = todays().filter(function(x){ return x.st.done; }).map(function(x){ return x.item.title; });
        if(done.length) t.push('- 완료: ' + done.join(', '));
        if(j.note) t.push('- 특이사항: ' + j.note);
        if(j.next) t.push('- 내일: ' + j.next);
        navigator.clipboard.writeText(t.join('\n')).then(function(){ status('업무일지를 복사했어요'); }, function(){ status('복사하지 못했어요', true); });
      } }, '복사 (카톡 보고용)'));
    },
    table:function(b, body){
      var rows = list('row').filter(function(r){ return r.block === b.id; });
      function editCol(c, i){
        form(c ? '열 수정' : '열 추가', [
          { key:'name', label:'열 이름', value:c && c.name },
          { key:'type', label:'종류', type:'select', value:c && c.type, options:[['text','글'],['number','숫자'],['check','체크'],['date','날짜'],['select','선택']] },
          { key:'options', label:'선택지(선택 종류일 때, 쉼표로 구분)', value:c && (c.options || []).join(', ') }
        ], function(v){
          if(!v.name) return;
          v.options = v.options.split(',').map(function(s){ return s.trim(); }).filter(Boolean);
          if(c) Object.assign(c, v); else b.cols.push(Object.assign({ id:uid('c') }, v));
          put('block', b.id, b);
        }, c ? function(){ b.cols.splice(i, 1); put('block', b.id, b); } : null);
      }
      body.appendChild(h('div', { class:'scroll' }, h('table', null,
        h('tr', null, b.cols.map(function(c, i){ return h('th', null, h('button', { class:'link', onclick:function(){ editCol(c, i); } }, c.name)); }), h('th')),
        rows.map(function(r){
          return h('tr', null, b.cols.map(function(c){
            var v = (r.v || {})[c.id];
            function save(val){ var cur = get('row', r.id); var nv = Object.assign({}, cur.v); nv[c.id] = val; put('row', r.id, Object.assign({}, cur, { v:nv })); }
            var el;
            if(c.type === 'select'){
              el = h('select', { onchange:function(){ save(this.value); } }, [''].concat(c.options || []).map(function(o){ return h('option', { value:o }, o || '-'); }));
              el.value = v || '';
            } else if(c.type === 'check') el = h('input', { type:'checkbox', checked:!!v, onchange:function(){ save(this.checked); } });
            else el = h('input', { type:c.type, maxlength:500, value:v == null ? '' : v, onchange:function(){ save(this.value); } });
            el.setAttribute('aria-label', c.name);
            return h('td', null, el);
          }), h('td', null, h('button', { class:'mini', onclick:function(){ del('row', r.id); render(); } }, '삭제')));
        }))));
      body.appendChild(h('button', { class:'add', onclick:function(){ put('row', uid('r'), { block:b.id, v:{}, order:rows.length ? rows[rows.length-1].order + 1 : 0 }); render(); } }, '+ 줄 추가'));
      body.appendChild(h('button', { class:'add', onclick:function(){ editCol(null); } }, '+ 열 추가'));
    },
    memo:function(b, body){ memoList(body, 5); },
    periodic:function(b, body){
      var cm = checksMap(), vc = vacations();
      var its = liveItems().filter(function(i){ return i.rep === 'weekly' || i.rep === 'monthly' || i.rep === 'last'; });
      its.forEach(function(i){
        var st = MD.todayState(i, today, cm, vc);
        body.appendChild(h('div', { class:'row' }, h('span', null, i.title, h('span', { class:'muted' }, ' · ' + repText(i))),
          h('span', { class:'muted' }, st.done ? '완료' : st.late ? '밀림' : st.show ? '오늘' : '')));
      });
      if(!its.length) body.appendChild(h('p', { class:'empty' }, '업무 체크에서 반복을 "요일 선택"이나 "매월"로 만들면 여기에 모여요.'));
    },
    links:function(b, body){
      function editLink(l, i){
        form(l ? '링크 수정' : '링크·도구 추가', [
          { key:'name', label:'이름', value:l && l.name },
          { key:'url', label:'주소(https://…) — 도구를 고르면 비워 두세요', value:l && l.url },
          { key:'tool', label:'도구', type:'select', value:(l && l.tool) || '', options:[['','없음']].concat(toolNames()) }
        ], function(v){
          if(v.url && !/^https?:\/\//i.test(v.url)) v.url = 'https://' + v.url;
          if(!v.name || !(v.url || v.tool)) return;
          b.links = b.links || []; if(l) b.links[i] = v; else b.links.push(v); put('block', b.id, b);
        }, l ? function(){ b.links.splice(i, 1); put('block', b.id, b); } : null);
      }
      body.appendChild(h('div', { class:'links' }, (b.links || []).map(function(l, i){
        var main = l.tool ? h('button', { onclick:function(){ openTool(l.tool); } }, l.name)
          : h('a', { href:/^https?:\/\//i.test(l.url) ? l.url : '#', target:'_blank', rel:'noopener noreferrer' }, l.name);
        return h('span', null, main, editing ? h('button', { class:'mini', onclick:function(){ editLink(l, i); } }, '수정') : null);
      })));
      body.appendChild(h('button', { class:'add', onclick:function(){ editLink(null); } }, '+ 링크·도구'));
    },
    schedule:function(b, body){
      var mine = events.filter(function(e){ return today >= e.day && today <= (e.end_day || e.day); });
      mine.forEach(function(e){ body.appendChild(h('div', { class:'row' }, h('span', null, e.title), h('span', { class:'muted' }, e.author || ''))); });
      if(!mine.length) body.appendChild(h('p', { class:'empty' }, '공유 캘린더에 오늘 일정이 없어요.'));
      var vc = vacations(), on = vc.indexOf(today) > -1;
      body.appendChild(h('button', { class:'add', onclick:function(){
        form('내 휴가일', [{ key:'v', label:'휴가 날짜(한 줄에 하나, 예: 2026-12-24). 이 날은 매일·요일 업무가 빠집니다.', type:'textarea', value:vc.join('\n') }], function(v){
          put('setting', 'main', Object.assign({}, get('setting','main'), { vacations:v.v.split(/[\s,]+/).filter(function(s){ return /^\d{4}-\d{2}-\d{2}$/.test(s); }) }));
        });
      } }, '내 휴가일 지정' + (on ? ' (오늘 휴가)' : '')));
    }
  };

  var memoQuery = '';
  function editMemo(m){
    form(m ? '메모 수정' : '새 메모', [
      { key:'title', label:'제목', value:m && m.title },
      { key:'text', label:'내용 (비밀번호는 적지 마세요)', type:'textarea', rows:8, value:m && m.text },
      { key:'pin', label:'맨 위에 고정', type:'check', value:m && m.pin }
    ], function(v){ if(v.title || v.text) put('memo', m ? m.id : uid('m'), Object.assign({ at:Date.now() }, m, v)); },
      m && function(){ del('memo', m.id); });
  }
  function memoList(body, limit){
    var all = list('memo').sort(function(a,b){ return (b.pin ? 1 : 0) - (a.pin ? 1 : 0) || (b.at || 0) - (a.at || 0); });
    var box = h('div');
    function fill(){
      box.textContent = '';
      var q = memoQuery.toLowerCase();
      var found = all.filter(function(m){ return !q || ((m.title || '') + (m.text || '')).toLowerCase().indexOf(q) > -1; });
      found.slice(0, q ? 100 : limit).forEach(function(m){
        box.appendChild(h('button', { class:'memo' + (m.pin ? ' pin' : ''), onclick:function(){ editMemo(m); } },
          h('b', null, (m.pin ? '📌 ' : '') + (m.title || '제목 없음')), (m.text || '').slice(0, limit > 100 ? 1000 : 80)));
      });
      if(!found.length) box.appendChild(h('p', { class:'empty' }, q ? '찾는 메모가 없어요.' : '아직 메모가 없어요.'));
      else if(!q && found.length > limit) box.appendChild(h('p', { class:'muted' }, '메모 탭에서 ' + found.length + '개 모두 볼 수 있어요.'));
    }
    body.appendChild(h('input', { type:'search', placeholder:'메모 검색', value:memoQuery, style:'width:100%', oninput:function(){ memoQuery = this.value; fill(); } }));
    body.appendChild(box); fill();
    body.appendChild(h('button', { class:'add', onclick:function(){ editMemo(null); } }, '+ 새 메모'));
  }

  /* ---------- 블록 틀과 화면 편집 ---------- */
  function addBlock(kind){
    var b = { kind:kind, title:KINDS[kind], w:kind === 'check' || kind === 'table' ? 3 : 1, order:list('block').length };
    if(kind === 'check') b.groups = [{ id:uid('g'), name:'할 일' }];
    if(kind === 'kanban') b.stages = [{id:'s1',name:'대기'},{id:'s2',name:'진행'},{id:'s3',name:'완료'}];
    if(kind === 'journal') b.fields = [];
    if(kind === 'table') b.cols = [{id:'c1',name:'날짜',type:'date'},{id:'c2',name:'내용',type:'text'},{id:'c3',name:'처리',type:'check'}];
    if(kind === 'links') b.links = [];
    put('block', uid('b'), b); render();
  }
  function placeBlock(id, beforeIndex){
    var all = list('block'), from = all.map(function(b){ return b.id; }).indexOf(id);
    if(from < 0) return;
    var m = all.splice(from, 1)[0]; all.splice(beforeIndex, 0, m); reorder('block', all);
  }
  function card(b, i, blocks){
    var body = h('div');
    var el = h('section', { class:'card w' + (b.w || 1) },
      editing ? h('div', { class:'tools' },
        h('span', { class:'drag muted' }, '⠿ 끌어서 이동'),
        h('button', { 'aria-label':'위로', onclick:function(){ move(blocks, i, -1, function(a){ reorder('block', a); }); } }, '▲'),
        h('button', { 'aria-label':'아래로', onclick:function(){ move(blocks, i, 1, function(a){ reorder('block', a); }); } }, '▼'),
        h('button', { onclick:function(){ b.w = (b.w || 1) % 3 + 1; put('block', b.id, b); render(); } }, '너비 ' + (b.w || 1) + '/3'),
        h('button', { onclick:function(){ ask('블록 이름', '이름', b.title, function(v){ b.title = v; put('block', b.id, b); }); } }, '이름 변경'),
        h('button', { onclick:function(){ del('block', b.id); render(); status('삭제했어요. 휴지통 탭에서 30일 안에 되살릴 수 있어요.'); } }, '삭제')) : null,
      h('div', { class:'card-h' }, h('h3', null, b.title)), body);
    if(render_[b.kind]) render_[b.kind](b, body);
    if(editing){ draggable(el, { kind:'block', id:b.id }); dropzone(el, 'block', function(d){ placeBlock(d.id, i); }); }
    return el;
  }

  var TYPE_NAME = { block:'블록', item:'업무', task:'진행 업무', row:'표의 줄', memo:'메모' };
  function renderTrash(grid){
    var box = h('section', { class:'card w3' }, h('div', { class:'card-h' }, h('h3', null, '휴지통 (30일)')));
    grid.appendChild(box);
    flush().then(function(){ return call(API, { action:'trash' }); }).then(function(res){
      if(!res.ok) throw new Error(res.error);
      var rows = res.docs.filter(function(d){ return TYPE_NAME[d.type]; });
      if(!rows.length) box.appendChild(h('p', { class:'empty' }, '지운 것이 없어요.'));
      rows.forEach(function(d){
        var v = d.data || {}, name = v.title || v.text || Object.keys(v.v || {}).map(function(k){ return v.v[k]; }).join(' ');
        box.appendChild(h('div', { class:'row' }, h('span', null, TYPE_NAME[d.type] + ' · ' + String(name).slice(0, 60)),
          h('button', { onclick:function(){
            docs[d.type + '/' + d.k] = { type:d.type, k:d.k, data:v }; revs[d.type + '/' + d.k] = d.rev;
            enqueue({ op:'restore', type:d.type, k:d.k });
            this.parentNode.remove(); status('되살렸어요');
          } }, '되살리기')));
      });
    }).catch(function(){ box.appendChild(h('p', { class:'empty' }, '휴지통을 불러오지 못했어요.')); });
  }

  function render(){
    if(!loaded) return;
    snapshot();
    var y = window.scrollY, grid = $('grid'), nums = $('nums'), bar = $('editBar');
    var d = new Date(today + 'T00:00:00Z');
    $('title').textContent = AUTH.id + '의 업무 대시보드';
    $('sub').textContent = (d.getUTCMonth()+1) + '월 ' + d.getUTCDate() + '일 (' + WK[d.getUTCDay()] + ')';
    document.body.classList.toggle('editing', editing);
    $('editBtn').textContent = editing ? '편집 완료' : '화면 편집';
    $('editBtn').classList.toggle('on', editing);
    grid.textContent = ''; nums.textContent = ''; bar.textContent = ''; bar.hidden = !(editing && tab === 'today');
    if(tab === 'memo'){
      var body = h('div');
      grid.appendChild(h('section', { class:'card w3' }, h('div', { class:'card-h' }, h('h3', null, '메모')), body));
      memoList(body, 500);
    } else if(tab === 'trash') renderTrash(grid);
    else {
      var t = todays(), tasks = list('task'), kb = list('block').filter(function(b){ return b.kind === 'kanban'; });
      var doing = tasks.filter(function(x){ return kb.some(function(b){ return b.id === x.block && b.stages.length > 1 && x.stage !== b.stages[b.stages.length-1].id; }); }).length;
      [['오늘 완료', t.filter(function(x){ return x.st.done; }).length + ' / ' + t.length], ['밀린 일', t.filter(function(x){ return x.st.late; }).length], ['남은 진행 업무', doing]]
        .forEach(function(n){ nums.appendChild(h('div', null, h('span', { class:'muted' }, n[0]), h('b', null, n[1]))); });
      if(editing){
        bar.appendChild(h('b', null, '블록 추가'));
        Object.keys(KINDS).forEach(function(k){ bar.appendChild(h('button', { onclick:function(){ addBlock(k); } }, '+ ' + KINDS[k])); });
        bar.appendChild(h('button', { onclick:function(){
          if(!confirm('블록 배치를 처음 구성으로 되돌릴까요? 업무·메모·표의 내용은 지우지 않고, 추가한 블록은 휴지통으로 갑니다.')) return;
          list('block').forEach(function(b){ del('block', b.id); }); seed(); render();
        } }, '기본 구성으로 되돌리기'));
      }
      var blocks = list('block');
      blocks.forEach(function(b, i){ grid.appendChild(card(b, i, blocks)); });
      if(!blocks.length) grid.appendChild(h('p', { class:'empty' }, '블록이 없어요. "화면 편집"을 눌러 추가하세요.'));
    }
    window.scrollTo(0, y);
  }

  $('tabs').addEventListener('click', function(e){
    var b = e.target.closest('button'); if(!b || !loaded) return;
    if(b.id === 'editBtn'){ editing = !editing; tab = 'today'; }
    else { tab = b.getAttribute('data-tab'); editing = false; }
    [].forEach.call(this.querySelectorAll('[data-tab]'), function(x){ x.classList.toggle('on', x.getAttribute('data-tab') === tab); });
    render();
  });

  /* ---------- 불러오기 ---------- */
  function later(){ clearTimeout(reloadTimer); reloadTimer = setTimeout(load, 3000); }
  var reloadTimer;
  function load(){
    if(loaded && busy()) return later();
    if(!loaded) status('불러오는 중…');
    var seen;
    // 보내지 못한 변경을 먼저 올린 뒤 받는다(옛 내용이 덮어쓰지 않도록)
    return flush().then(function(){ seen = changes; return call(API, { action:'load', since:MD.add(today, -35) }); }).then(function(res){
      if(!res.ok){ status(res.error, true); if(!loaded) $('grid').textContent = res.error; return; }
      // 받는 사이에 고쳤거나 입력 중이면 이 응답은 버리고 다시 받는다(화면이 옛 값으로 돌아가지 않게)
      if(loaded && (changes !== seen || busy() || sending)) return later();
      docs = {}; revs = {};
      res.docs.forEach(function(d){ var k = d.type + '/' + d.k; docs[k] = { type:d.type, k:d.k, data:d.data }; revs[k] = d.rev; });
      queued().forEach(function(q){ if(q.op === 'put') docs[q.type + '/' + q.k] = { type:q.type, k:q.k, data:q.data }; else if(q.op === 'del') delete docs[q.type + '/' + q.k]; });
      var first = !loaded; loaded = true; if(first && !queued().length) status('');
      if(!get('setting','main')){ seed(); put('setting', 'main', { vacations:[] }); }   // 처음 한 번만(블록을 모두 지운 사람에게 다시 만들지 않는다)
      backfill(); render();
      call(CAL_API, { action:'cal_list', from:today, to:today }).then(function(r){ if(r.ok){ events = r.items || []; if(!busy()) render(); } }).catch(function(){});
    }).catch(function(){
      status('서버에 연결하지 못했어요. 잠시 뒤 새로고침해 주세요.', true);
    });
  }
  function busy(){ return $('dlg').open || /^(INPUT|TEXTAREA|SELECT)$/.test((document.activeElement || {}).tagName); }
  // 날짜가 바뀌었거나 다른 기기에서 고친 내용을 화면에 돌아왔을 때 다시 받는다
  setInterval(function(){ if(MD.kstToday() !== today && !busy()){ today = MD.kstToday(); load(); } }, 60000);
  document.addEventListener('visibilitychange', function(){ if(!document.hidden && loaded && !busy()){ today = MD.kstToday(); load(); } });
  window.addEventListener('online', flush);
  load();
})();
