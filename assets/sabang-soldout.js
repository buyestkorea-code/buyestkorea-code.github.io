/* 사방넷 자동화 「품절」 탭 (2026-12-14)
 * 흐름: 직원이 이카운트 당일 재고변동표를 올림 → 미니PC가 사방넷 단품대량수정 자료를 내려받아 올림
 *       → 이 화면이 한 번 판정해 보여 줌 → 직원 「품절 승인」 → 승인한 그대로의 파일을 미니PC가 사방넷에 반영.
 * 판정 규칙은 툴킷 「MD 품절」(index.html 의 rvm… 함수)과 같다. 규칙을 고치면 두 곳을 같이 고칠 것.
 * 첫 버전(사장님 12-14 확정): 재고가 줄어드는 것(품절·수량 감소)만 반영, 재입고·증가는 목록으로만 보여 주고 반영하지 않음.
 */
(function (root) {
  'use strict';

  // ================= 1. 판정 (화면 없이도 도는 부분 — test/soldout-core.test.mjs 로 시험) =================
  function xmlUnescape(s) {
    return s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'")
      .replace(/&#(\d+);/g, function (_, d) { return String.fromCharCode(+d); })
      .replace(/&#x([0-9a-fA-F]+);/g, function (_, h) { return String.fromCharCode(parseInt(h, 16)); })
      .replace(/&amp;/g, '&');
  }
  async function inflateRaw(bytes) {
    var ds = new DecompressionStream('deflate-raw');
    return new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(ds)).arrayBuffer());
  }
  async function readZip(buf) {
    var view = new DataView(buf), bytes = new Uint8Array(buf), eocd = -1;
    for (var i = bytes.length - 22; i >= 0; i--) { if (view.getUint32(i, true) === 0x06054b50) { eocd = i; break; } }
    if (eocd === -1) throw new Error('엑셀(.xlsx) 파일이 아닙니다.');
    var n = view.getUint16(eocd + 10, true), p = view.getUint32(eocd + 16, true), dec = new TextDecoder('utf-8'), files = {};
    for (var k = 0; k < n; k++) {
      if (view.getUint32(p, true) !== 0x02014b50) throw new Error('엑셀 파일이 손상됐습니다.');
      var method = view.getUint16(p + 10, true), compSize = view.getUint32(p + 20, true);
      var nameLen = view.getUint16(p + 28, true), extraLen = view.getUint16(p + 30, true), commentLen = view.getUint16(p + 32, true);
      var local = view.getUint32(p + 42, true), name = dec.decode(bytes.subarray(p + 46, p + 46 + nameLen));
      var start = local + 30 + view.getUint16(local + 26, true) + view.getUint16(local + 28, true);
      files[name] = { method: method, data: bytes.subarray(start, start + compSize) };
      p += 46 + nameLen + extraLen + commentLen;
    }
    return {
      names: Object.keys(files),
      text: async function (name) {
        var f = files[name]; if (!f) return '';
        return dec.decode(f.method === 0 ? f.data : await inflateRaw(f.data));
      }
    };
  }
  function parseSharedStrings(xml) {
    var out = [], re = /<si\s*\/>|<si(?:\s[^>]*)?>([\s\S]*?)<\/si>/g, m;
    while ((m = re.exec(xml))) {
      var t = '', tr = /<t(?:\s[^>]*)?>([\s\S]*?)<\/t>/g, x;
      if (m[1]) while ((x = tr.exec(m[1]))) t += xmlUnescape(x[1]);
      out.push(t);
    }
    return out;
  }
  // 8만 행짜리 사방넷 단품 파일도 1~2초에 읽도록 엑셀 라이브러리 대신 직접 읽는다 (「MD 품절」과 같은 방식). 첫 시트만.
  async function readXlsxAoa(buf) {
    var zip = await readZip(buf);
    var wbXml = await zip.text('xl/workbook.xml'), relsXml = await zip.text('xl/_rels/workbook.xml.rels');
    var rid = (/<sheet\b[^>]*\br:id="([^"]+)"/.exec(wbXml) || [])[1], target = null, rm, relRe = /<Relationship\b[^>]*>/g;
    while ((rm = relRe.exec(relsXml))) {
      if ((/\bId="([^"]+)"/.exec(rm[0]) || [])[1] === rid) target = (/\bTarget="([^"]+)"/.exec(rm[0]) || [])[1];
    }
    if (!target) target = 'worksheets/sheet1.xml';
    target = target.replace(/^\.?\//, ''); if (target.indexOf('xl/') !== 0) target = 'xl/' + target;
    var shared = parseSharedStrings(await zip.text('xl/sharedStrings.xml'));
    var xml = await zip.text(target);
    if (!xml) throw new Error('엑셀 시트를 찾지 못했습니다.');
    var rowRe = /<row r="(\d+)"[^>]*>([\s\S]*?)<\/row>/g, aoa = [], m;
    while ((m = rowRe.exec(xml))) {
      var arr = [], cm, cellRe = /<c r="([A-Z]+)\d+"([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g;
      while ((cm = cellRe.exec(m[2]))) {
        var col = 0; for (var i = 0; i < cm[1].length; i++) col = col * 26 + (cm[1].charCodeAt(i) - 64);
        var attrs = cm[2], body = cm[3] || '', val = null;
        var isM = /<is>([\s\S]*?)<\/is>/.exec(body);
        if (isM) { val = ''; var tr = /<t(?:\s[^>]*)?>([\s\S]*?)<\/t>/g, x; while ((x = tr.exec(isM[1]))) val += xmlUnescape(x[1]); }
        else {
          var vM = /<v(?:\s[^>]*)?>([\s\S]*?)<\/v>/.exec(body);
          if (vM) {
            if (/\bt="s"/.test(attrs)) val = shared[parseInt(vM[1], 10)] || '';
            else if (/\bt="/.test(attrs) && !/\bt="n"/.test(attrs)) val = xmlUnescape(vM[1]);   // 글자·수식 결과
            else { var nv = Number(vM[1]); val = isFinite(nv) && vM[1] !== '' ? nv : xmlUnescape(vM[1]); }   // 숫자 칸은 숫자로 (올릴 파일에 글자로 바뀌어 들어가지 않게)
          }
        }
        arr[col - 1] = val;
      }
      aoa[parseInt(m[1], 10) - 1] = arr;
    }
    for (var r = 0; r < aoa.length; r++) if (!aoa[r]) aoa[r] = [];
    return aoa;
  }

  function findHeaderRowIdx(aoa, fn) { for (var i = 0; i < aoa.length; i++) { if (aoa[i] && fn(aoa[i])) return i; } return -1; }
  function headerColMap(row) {
    var col = {};
    (row || []).forEach(function (v, i) {
      if (v === null || v === undefined) return;
      var key = String(v).split('\n')[0].trim();
      if (key && !(key in col)) col[key] = i;
    });
    return col;
  }
  var num = function (v) { return v == null ? 0 : (Number(v) || 0); };

  function parseSabang(aoa) {
    var hIdx = findHeaderRowIdx(aoa, function (r) { return r[0] && String(r[0]).indexOf('사방넷상품코드') !== -1; });
    if (hIdx === -1) throw new Error('사방넷 단품대량수정 파일이 아닙니다 ("사방넷상품코드" 머리줄 없음).');
    var col = headerColMap(aoa[hIdx]);
    ['사방넷상품코드', '상품명', '옵션상세명칭', '현재고'].forEach(function (need) { if (!(need in col)) throw new Error('사방넷 파일에 "' + need + '" 열이 없습니다.'); });
    var dataStart = -1;
    for (var r = hIdx + 1; r < aoa.length; r++) {
      var v0 = aoa[r] && aoa[r][col['사방넷상품코드']];
      if (v0 && /^\d+-\d+$/.test(String(v0).trim())) { dataStart = r; break; }
    }
    if (dataStart === -1) throw new Error('사방넷 파일에 상품 줄이 없습니다.');
    return { aoa: aoa, col: col, hIdx: hIdx, dataStart: dataStart, rows: aoa.length - dataStart };
  }
  function parseEcount(aoa) {
    var hIdx = findHeaderRowIdx(aoa, function (r) { return String(r[0] == null ? '' : r[0]).trim() === '품목코드'; });
    if (hIdx === -1) throw new Error('이카운트 재고변동표가 아닙니다 ("품목코드" 머리줄 없음).');
    var col = headerColMap(aoa[hIdx]), sub = headerColMap(aoa[hIdx + 1] || []);
    ['구매', '판매'].forEach(function (k) { if (!(k in col) && (k in sub)) col[k] = sub[k]; });
    ['품목코드', '품목명', '규격', '잔량'].forEach(function (need) { if (!(need in col)) throw new Error('재고변동표에 "' + need + '" 열이 없습니다.'); });
    var items = [];
    for (var r = hIdx + 1; r < aoa.length; r++) {
      var row = aoa[r], code = row && row[col['품목코드']];
      if (code == null || !/^\d+$/.test(String(code).trim())) continue;
      items.push({
        code: String(code).trim(), name: String(row[col['품목명']] || '').trim(),
        spec: row[col['규격']] == null ? '' : (typeof row[col['규격']] === 'number' ? row[col['규격']] : String(row[col['규격']]).trim()),
        prevStock: num(row[col['전일재고']]), buy: num(row[col['구매']]), sale: num(row[col['판매']]), remain: num(row[col['잔량']])
      });
    }
    if (!items.length) throw new Error('재고변동표에서 품목을 하나도 읽지 못했습니다.');
    return { items: items };
  }

  // ---- 아래 규칙 함수들은 index.html 「MD 품절」의 rvm… 함수와 같은 내용 ----
  function normalizeSpec(v) {
    var s = (v === null || v === undefined ? '' : String(v)).trim().toUpperCase();
    s = s.replace(/\(/g, ' ').replace(/\)/g, ' ').replace(/\s+/g, ' ').trim();
    return s.replace(/^(\d+)Y$/, '$1A');   // 키즈: 이카운트 4Y = 사방넷 4A
  }
  function specCandidates(v) {
    var out = [normalizeSpec(v)];
    var n = typeof v === 'number' ? v : (/^\d+$/.test(String(v == null ? '' : v).trim()) ? Number(v) : NaN);
    if (isFinite(n) && n >= 20000 && n <= 60000) {   // "2-4"가 엑셀에서 날짜로 바뀐 경우
      var d = new Date(Date.UTC(1899, 11, 30) + Math.round(n) * 86400000), mo = d.getUTCMonth() + 1, da = d.getUTCDate();
      out.push(normalizeSpec(mo + '-' + da), normalizeSpec(da + '-' + mo));
    }
    return out;
  }
  function specsMatch(ecSpec, sbSpec) {
    var eL = specCandidates(ecSpec), sL = specCandidates(sbSpec);
    for (var i = 0; i < eL.length; i++) for (var j = 0; j < sL.length; j++) {
      var e = eL[i], s = sL[j];
      if (e === s) return true;
      if (e === 'TU' && (s === '' || s === 'FREE')) return true;
    }
    return false;
  }
  // 상품명 끝에서부터 한글이 아닌 토큰이 이어지는 구간 = 품번. 끝의 사이즈 괄호는 먼저 뗀다.
  function codeSuffix(name) {
    var toks = String(name || '').replace(/\s*\([^)]*\)\s*$/, '').trim().split(/\s+/).filter(Boolean), i = toks.length;
    while (i > 0 && !/[가-힣]/.test(toks[i - 1])) i--;
    return toks.slice(i).join(' ');
  }
  var LABEL_WORDS = ['하자', '스크래치'];
  function labelParts(text) {
    var t = String(text || '').trim().replace(/^\[|\]$/g, '');
    for (var i = 0; i < LABEL_WORDS.length; i++) {
      var w = LABEL_WORDS[i];
      if (t.indexOf(w) === 0) { var mm = /(\d+)\s*$/.exec(t.slice(w.length)); return { base: w, num: mm ? mm[1] : '' }; }
    }
    return null;
  }
  function ecLabelParts(name) { var m = /^\[([^\]]+)\]/.exec(String(name || '').trim()); return m ? labelParts(m[1]) : null; }
  function sbLabelParts(name) { return labelParts(String(name || '').trim().split(/\s+/)[0] || ''); }
  function ecLabel(name) { var l = ecLabelParts(name); return l ? l.base : null; }
  function sbLabel(name) { var l = sbLabelParts(name); return l ? l.base : null; }
  function labelNumOk(ecName, sbName) { var e = ecLabelParts(ecName), b = sbLabelParts(sbName); return !e || !b || !(e.num && b.num && e.num !== b.num); }
  function seasonHold(name) { return String(name || '').indexOf('시즌변경') !== -1; }

  // 재고변동표 품목 ↔ 사방넷 단품 줄 연결 (「MD 품절」의 파일 올리기 방식과 같은 결과)
  function match(sb, items) {
    var aoa = sb.aoa, col = sb.col, nameGroups = {}, codeMap = {}, results = [];
    for (var r = sb.dataStart; r < aoa.length; r++) {
      var row = aoa[r], c0 = row && row[col['사방넷상품코드']];
      if (!c0 || !/^\d+-\d+$/.test(String(c0).trim())) continue;
      var nm = String(row[col['상품명']] || '').trim();
      if (!nm) continue;
      (nameGroups[nm] = nameGroups[nm] || []).push(r);
    }
    Object.keys(nameGroups).forEach(function (name) { var code = codeSuffix(name); if (code) (codeMap[code] = codeMap[code] || []).push(name); });
    var cur = function (ri) { return num(aoa[ri][col['현재고']]); };
    items.forEach(function (it) {
      var ecCode = codeSuffix(it.name), cand = ecCode ? (codeMap[ecCode] || []) : [];
      if (!cand.length) { results.push({ item: it, status: 'notFound' }); return; }
      var label = ecLabel(it.name), rows = [];
      cand.forEach(function (name) {
        if (sbLabel(name) !== label || !labelNumOk(it.name, name)) return;
        nameGroups[name].forEach(function (ri) { if (specsMatch(it.spec, aoa[ri][col['옵션상세명칭']])) rows.push({ rowIdx: ri, sbName: name }); });
      });
      if (seasonHold(it.name)) {   // 시즌변경 대기: 옛 사방넷 상품에 반영하지 않음
        var hr = { item: it, status: 'hold', sbName: rows.length ? rows[0].sbName : cand.join(' / ') };
        if (rows.length) { hr.sbRowIdx = rows[0].rowIdx; hr.curStock = cur(rows[0].rowIdx); }
        results.push(hr); return;
      }
      if (!rows.length && !(Number(it.remain) > 0)) return;   // 재고 없는 옵션이 사방넷에 없는 건 정상
      if (!rows.length) { results.push({ item: it, status: 'specMismatch', sbName: cand.join(' / ') }); return; }
      if (rows.length === 1) {
        var c = cur(rows[0].rowIdx);
        results.push(c === it.remain ? { item: it, status: 'noChange', sbRowIdx: rows[0].rowIdx, sbName: rows[0].sbName, curStock: c }
          : { item: it, status: 'changed', sbRowIdx: rows[0].rowIdx, sbName: rows[0].sbName, curStock: c, newStock: it.remain });
        return;
      }
      rows.forEach(function (m) { results.push({ item: it, status: 'dupChanged', sbRowIdx: m.rowIdx, sbName: m.sbName, curStock: cur(m.rowIdx), newStock: it.remain }); });
    });
    return { results: results, nameGroups: nameGroups };
  }

  // 무엇을 반영하고 무엇을 사람에게 넘길지 (첫 버전: 줄어드는 것만 반영)
  function plan(sb, matched) {
    var aoa = sb.aoa, col = sb.col, byRow = {}, apply = [], up = [], check = [], info = [];
    var line = function (r, extra) {
      var o = { name: r.item.name, spec: r.item.spec == null ? '' : String(r.item.spec), ecCode: r.item.code, sbName: r.sbName || '',
        sbCode: r.sbRowIdx === undefined ? '' : String(aoa[r.sbRowIdx][col['사방넷상품코드']] || '').trim(),
        sbSpec: r.sbRowIdx === undefined ? '' : String(aoa[r.sbRowIdx][col['옵션상세명칭']] == null ? '' : aoa[r.sbRowIdx][col['옵션상세명칭']]),
        sbRowIdx: r.sbRowIdx, cur: r.curStock === undefined ? '' : r.curStock, remain: r.item.remain };
      for (var k in extra) o[k] = extra[k];
      return o;
    };
    matched.results.forEach(function (r) {
      if (r.status === 'hold') check.push(line(r, { why: '시즌변경 대기 — 반영하지 않음' }));
      else if (r.status === 'specMismatch') info.push(line(r, { why: '사방넷에 이 사이즈 옵션이 없음' }));
      else if (r.status === 'notFound') info.push(line(r, { why: '사방넷에 이 품번 상품이 없음' }));
      else if (r.status !== 'noChange') (byRow[r.sbRowIdx] = byRow[r.sbRowIdx] || []).push(r);
    });
    Object.keys(byRow).forEach(function (k) {
      var rs = byRow[k], targets = {};
      rs.forEach(function (r) { targets[Math.max(0, r.newStock)] = 1; });
      if (Object.keys(targets).length > 1) {   // 이카운트 코드 여러 개가 같은 사방넷 줄에 다른 수량으로 걸림
        rs.forEach(function (r) { check.push(line(r, { why: '수량 충돌 — 같은 사방넷 옵션에 이카운트 코드 ' + rs.length + '개 (잔량 ' + rs.map(function (x) { return x.item.remain; }).join('·') + ')' })); });
        return;
      }
      var r0 = rs[0], next = Math.max(0, r0.newStock), c = r0.curStock;
      if (next < c) apply.push(line(r0, { next: next, kind: next === 0 ? '품절' : '감소' }));
      else if (next > c) up.push(line(r0, { next: next, kind: c <= 0 ? '재입고' : '증가' }));
    });
    // 반영 뒤 옵션이 전부 0이 되는 상품 (일시중지 후보 — 참고 표시만)
    var after = {}; apply.forEach(function (a) { after[a.sbRowIdx] = a.next; });
    var allOut = {};
    apply.forEach(function (a) {
      if (a.sbName in allOut) return;
      var total = 0; (matched.nameGroups[a.sbName] || []).forEach(function (ri) { total += (ri in after) ? after[ri] : Math.max(0, num(aoa[ri][col['현재고']])); });
      allOut[a.sbName] = total === 0;
    });
    apply.forEach(function (a) { a.allOut = !!allOut[a.sbName]; });
    var by = function (a, b) { return String(a.sbName).localeCompare(String(b.sbName), 'ko') || String(a.sbCode).localeCompare(String(b.sbCode)); };
    apply.sort(function (a, b) { return (a.kind === b.kind ? 0 : a.kind === '품절' ? -1 : 1) || by(a, b); }); up.sort(by);
    return {
      apply: apply, up: up, check: check, info: info,
      counts: { soldout: apply.filter(function (a) { return a.kind === '품절'; }).length, down: apply.filter(function (a) { return a.kind === '감소'; }).length,
        up: up.length, check: check.length, info: info.length, allOut: Object.keys(allOut).filter(function (n) { return allOut[n]; }).length }
    };
  }
  // 사방넷에 올릴 파일: 원본 머리줄 그대로 + 반영할 줄만(현재고만 새 값) — 「MD 품절」의 「변동분만」 파일과 같은 모양
  function buildOutputAoa(sb, apply) {
    var head = sb.aoa.slice(0, sb.dataStart);
    return head.concat(apply.map(function (a) { var row = sb.aoa[a.sbRowIdx].slice(); row[sb.col['현재고']] = a.next; return row; }));
  }
  function listAoa(pl) {
    var out = [['구분', '사방넷상품코드', '사방넷 상품명', '사방넷 옵션', '기존 현재고', '새 현재고', '이카운트 품목코드', '이카운트 품목명', '규격', '이카운트 잔량', '비고']];
    pl.apply.forEach(function (a) { out.push(['반영-' + a.kind, a.sbCode, a.sbName, a.sbSpec, a.cur, a.next, a.ecCode, a.name, a.spec, a.remain, a.allOut ? '전 옵션 품절' : '']); });
    pl.up.forEach(function (a) { out.push(['반영 안 함-' + a.kind, a.sbCode, a.sbName, a.sbSpec, a.cur, a.next, a.ecCode, a.name, a.spec, a.remain, '']); });
    pl.check.forEach(function (a) { out.push(['확인 필요', a.sbCode, a.sbName, a.sbSpec, a.cur, '', a.ecCode, a.name, a.spec, a.remain, a.why]); });
    pl.info.forEach(function (a) { out.push(['참고', a.sbCode, a.sbName, a.sbSpec, a.cur, '', a.ecCode, a.name, a.spec, a.remain, a.why]); });
    return out;
  }
  function toCsv(aoa) {
    return aoa.map(function (row) { return row.map(function (v) { v = v == null ? '' : String(v); return /[",\n\r]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }).join(','); }).join('\r\n');
  }
  var core = { readXlsxAoa: readXlsxAoa, parseSabang: parseSabang, parseEcount: parseEcount, match: match, plan: plan, buildOutputAoa: buildOutputAoa, listAoa: listAoa, toCsv: toCsv, codeSuffix: codeSuffix, specsMatch: specsMatch };

  // ================= 2. 화면 =================
  var LABEL = { uploading: '올리는 중', so_uploaded: '사방넷 자료 받는 중', so_fetched: '확인 · 승인 대기', so_approved: '사방넷 반영 중', so_done: '반영 완료', needs_fix: '확인 필요' };
  var TAG = { uploading: 't-you', so_uploaded: 't-pc', so_fetched: 't-you', so_approved: 't-pc', so_done: 't-done', needs_fix: 't-bad' };
  var BUSY = ['so_uploaded', 'so_approved'];
  var APPROVED_DIR = '승인/';
  var XLSX_LIB = 'assets/libs/xlsx.full-0.20.2.min.js';
  var STEPS = [['so_uploaded', '재고변동표 올림', '직원'], ['so_fetched', '사방넷 자료 받음', '미니PC'], ['so_approved', '품절 승인', '담당자'], ['so_done', '사방넷 반영', '미니PC']];

  function mount(el, H) {
    var esc = H.esc, when = H.when, api = H.api, say = H.say;
    var list = [], cur = null, calc = null, calcKey = '', calcBusy = false, open = {};
    var enc = function (p) { return p.split('/').map(encodeURIComponent).join('/'); };
    var bid = function () { return encodeURIComponent(cur.id); };

    el.innerHTML = '<div class="grid">' +
      '<section aria-labelledby="soListTitle"><div class="list-head"><h2 id="soListTitle">품절 처리</h2>' +
      '<button class="btn" id="soNew" style="margin-left:auto;padding:6px 12px;font-size:13px">오늘 재고변동표 올리기</button>' +
      '<input type="file" id="soFile" accept=".xlsx,.xls" class="hidden"></div><div id="soList"></div></section>' +
      '<section id="soDetail" class="card detail" aria-live="polite"></section></div>';
    var $ = function (s) { return el.querySelector(s); };

    function drawList() {
      $('#soList').innerHTML = list.length ? list.slice(0, open.all ? 999 : 8).map(function (b) {
        return '<div class="brow"><button class="batch" data-so="' + esc(b.id) + '" aria-current="' + !!(cur && cur.id === b.id) + '"><div class="name">' + esc(b.id) + '</div>' +
          '<div class="meta"><span class="stage-tag ' + TAG[b.stage] + '">' + (LABEL[b.stage] || esc(b.stage)) + '</span><span>' + esc(b.updatedBy) + ' · ' + when(b.updatedAt) + '</span></div></button></div>';
      }).join('') + (list.length > 8 && !open.all ? '<button class="more-batches" data-soact="all">이전 기록 ' + (list.length - 8) + '개 더 보기 ▼</button>' : '')
        : '<div class="empty">아직 올린 재고변동표가 없습니다.<br><b>오늘 재고변동표 올리기</b>로 시작하세요.</div>';
    }
    function rail(stage) {
      var at = stage === 'needs_fix' || stage === 'uploading' ? -1 : STEPS.findIndex(function (s) { return s[0] === stage; });
      return '<ol class="so-rail">' + STEPS.map(function (s, i) {
        var cls = stage === 'so_done' || i <= at ? 'on' : i === at + 1 && stage !== 'needs_fix' ? 'now' : '';
        return '<li class="' + cls + '"><b>' + s[1] + '</b><span>' + s[2] + '</span></li>';
      }).join('') + '</ol>';
    }
    function table(rows, cols) {
      if (!rows.length) return '';
      var lim = 300;
      return '<div class="so-wrap"><table class="so-table"><thead><tr>' + cols.map(function (c) { return '<th' + (c[2] ? ' class="n"' : '') + '>' + c[0] + '</th>'; }).join('') + '</tr></thead><tbody>' +
        rows.slice(0, lim).map(function (r) { return '<tr>' + cols.map(function (c) { var v = typeof c[1] === 'function' ? c[1](r) : r[c[1]]; return '<td' + (c[2] ? ' class="n"' : '') + '>' + (c[3] ? v : esc(v)) + '</td>'; }).join('') + '</tr>'; }).join('') +
        '</tbody></table></div>' + (rows.length > lim ? '<p class="muted small">처음 ' + lim + '줄만 보입니다. 전체는 「판정 목록 받기」 파일에 있습니다 (' + rows.length + '줄).</p>' : '');
    }
    function group(key, title, n, tone, note, body) {
      var isOpen = open[key] === undefined ? (key === 'apply' || key === 'check') : open[key];
      return '<div class="so-group ' + tone + '"><button class="so-ghead" data-sofold="' + key + '" aria-expanded="' + isOpen + '"' + (n ? '' : ' disabled') + '>' +
        '<b>' + title + '</b><span class="so-n">' + n + '</span><span class="so-note">' + note + '</span>' + (n ? '<i>' + (isOpen ? '접기 ▲' : '펼치기 ▼') + '</i>' : '') + '</button>' + (n && isOpen ? body : '') + '</div>';
    }
    function planHtml() {
      if (calc && calc.error) return '<div class="so-alert bad"><b>판정하지 못했습니다.</b> ' + esc(calc.error) + '</div>';
      if (!calc || calcBusy) return '<div class="so-alert">재고변동표와 사방넷 자료를 읽어 판정하는 중입니다…</div>';
      var p = calc.plan, c = p.counts, nA = c.soldout + c.down;
      var applyCols = [['구분', function (r) { return '<span class="so-kind ' + (r.kind === '품절' ? 'out' : '') + '">' + r.kind + '</span>' + (r.allOut ? ' <span class="so-kind all">전 옵션 품절</span>' : ''); }, 0, 1],
        ['사방넷 상품명', 'sbName'], ['옵션', 'sbSpec'], ['지금', 'cur', 1], ['→ 반영 후', 'next', 1], ['사방넷상품코드', 'sbCode']];
      return '<p class="so-basis">재고변동표 ' + calc.ecItems + '품목 · 사방넷 단품 ' + calc.sbRows.toLocaleString('ko-KR') + '줄 (' + esc(calc.sbFile) + ', ' + when(calc.sbAt) + ' 받음)</p>' +
        group('apply', '사방넷에 반영', nA, 'go', '품절 ' + c.soldout + ' · 수량 감소 ' + c.down + (c.allOut ? ' · 전 옵션 품절 상품 ' + c.allOut : ''), table(p.apply, applyCols)) +
        group('check', '확인 필요', c.check, 'warn', '자동 반영에서 뺐습니다. 직접 확인해 주세요.', table(p.check, [['사유', 'why'], ['이카운트 품목명', 'name'], ['규격', 'spec'], ['잔량', 'remain', 1], ['사방넷 상품명', 'sbName'], ['사방넷 현재고', 'cur', 1]])) +
        group('up', '재입고 · 증가', c.up, 'quiet', '이번에는 반영하지 않습니다 (목록만).', table(p.up, [['구분', 'kind'], ['사방넷 상품명', 'sbName'], ['옵션', 'sbSpec'], ['지금', 'cur', 1], ['이카운트 잔량', 'next', 1], ['사방넷상품코드', 'sbCode']])) +
        group('info', '참고', c.info, 'quiet', '사방넷에 상품·옵션이 없는 품목입니다.', table(p.info, [['사유', 'why'], ['이카운트 품목명', 'name'], ['규격', 'spec'], ['잔량', 'remain', 1], ['사방넷 상품명', 'sbName']])) +
        '<div class="row so-actions">' + (nA
          ? '<button class="btn primary" data-soact="approve">품절 승인 · ' + nA + '줄 사방넷 반영</button>'
          : '<span class="muted">사방넷에 반영할 품절·감소가 없습니다. 이 기록은 지워도 됩니다.</span>') +
        '<button class="btn" data-soact="dlList">판정 목록 받기</button></div>';
    }
    function drawDetail() {
      var d = $('#soDetail');
      if (!cur) { d.innerHTML = '<div class="empty">왼쪽에서 기록을 고르거나, <b>오늘 재고변동표 올리기</b>로 이카운트 당일 재고변동표(.xlsx)를 올리세요.<br>올리면 미니PC가 사방넷 단품 자료를 받아 오고, 여기서 품절 목록을 확인한 뒤 승인합니다.</div>'; return; }
      var b = cur, pc = H.pcInfo(), body = '';
      var pcLine = !pc ? '' : !pc.online ? '<p class="so-alert bad">미니PC 연결이 끊겨 있습니다. 미니PC가 켜지면 이어서 처리합니다.</p>' : '';
      if (b.stage === 'uploading') body = '<div class="so-alert">재고변동표를 올리는 중에 멈춘 기록입니다. 지우고 다시 올려 주세요.</div>';
      else if (b.stage === 'so_uploaded') body = pcLine + '<div class="so-alert">미니PC가 사방넷에서 단품대량수정 자료를 내려받는 중입니다. 끝나면 여기에 품절 목록이 나옵니다.</div>';
      else if (b.stage === 'so_fetched') body = planHtml();
      else if (b.stage === 'so_approved') body = pcLine + '<div class="so-alert">승인한 파일을 미니PC가 사방넷에 반영하고, 반영된 수량을 다시 조회해 대조하는 중입니다.</div>';
      else if (b.stage === 'so_done') body = '<div class="so-alert ok"><b>사방넷 반영 완료.</b> ' + esc(b.note || '') + '<br><span class="small">쇼핑몰 송신은 사방넷 스케줄러가 합니다.</span></div>';
      else if (b.stage === 'needs_fix') body = '<div class="so-alert bad"><b>확인 필요.</b> ' + esc(b.note || '') + '</div><div class="row so-actions"><button class="btn primary" data-soact="retry">처음부터 다시 (사방넷 자료 새로 받기)</button></div>';
      var files = (b.files || []).slice().sort(function (x, y) { return x.area.localeCompare(y.area) || x.path.localeCompare(y.path); });
      var fileHtml = files.length ? '<h3 class="so-h3">파일</h3><ul class="so-files">' + files.map(function (f) {
        var who = f.area === 'out' ? '미니PC' : f.path.indexOf(APPROVED_DIR) === 0 ? '승인' : '직원';
        return '<li><button data-sofile="' + esc(f.area + '|' + f.path) + '">' + esc(f.path) + '</button><span class="muted small">' + who + ' · ' + H.kb(f.size) + '</span></li>';
      }).join('') + '</ul>' : '';
      var hist = (b.history || []).slice(-6).reverse().map(function (h) { return '<li><span>' + when(h.at) + '</span><b>' + esc(LABEL[h.to] || h.to) + '</b><span class="muted">' + esc(h.by) + (h.note ? ' — ' + esc(h.note) : '') + '</span></li>'; }).join('');
      d.innerHTML = '<div class="so-head"><h2>' + esc(b.id) + '</h2><span class="stage-tag ' + TAG[b.stage] + '">' + (LABEL[b.stage] || esc(b.stage)) + '</span>' +
        '<span class="so-headbtn">' + (BUSY.indexOf(b.stage) >= 0 ? '<button class="btn danger" data-soact="stop">중지</button>' : '<button class="btn danger" data-soact="del">지우기</button>') + '</span></div>' +
        rail(b.stage) + body + fileHtml + (hist ? '<h3 class="so-h3">기록</h3><ul class="so-hist">' + hist + '</ul>' : '');
    }

    async function openOne(id, quiet) {
      var d = await (await api('/api/batches/' + encodeURIComponent(id))).json();
      cur = Object.assign({}, d.batch, { files: d.files });
      drawList(); drawDetail();
      if (cur.stage === 'so_fetched') compute().catch(function (x) { if (!quiet) say(x.message); });
    }
    async function bytes(area, path) { return (await api('/api/files/' + bid() + '/' + area + '/' + enc(path))).arrayBuffer(); }
    async function readAny(buf, name) {
      if (/\.xlsx$/i.test(name)) { try { return await core.readXlsxAoa(buf); } catch (x) { /* 아래 라이브러리로 다시 */ } }
      await H.loadLib(XLSX_LIB);
      var wb = root.XLSX.read(buf, { type: 'array' });
      return root.XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { header: 1, defval: null, raw: true });
    }
    function pickFiles(b) {
      var ec = (b.files || []).filter(function (f) { return f.area === 'src' && f.path.indexOf('/') === -1 && /\.(xlsx|xls)$/i.test(f.path); })[0];
      var sbs = (b.files || []).filter(function (f) { return f.area === 'out' && /\.xlsx$/i.test(f.path) && /단품/.test(f.path); })
        .sort(function (x, y) { return String(y.uploaded).localeCompare(String(x.uploaded)); });
      return { ec: ec, sb: sbs[0] };
    }
    async function compute() {
      var b = cur, pf = pickFiles(b), key = b.id + '|' + b.updatedAt + '|' + (pf.sb ? pf.sb.uploaded : '');
      if (calcKey === key || calcBusy) return;
      calcBusy = true; calc = null; drawDetail();
      try {
        if (!pf.ec) throw new Error('이 기록에 재고변동표 파일이 없습니다.');
        if (!pf.sb) throw new Error('미니PC가 올린 사방넷 단품 자료(…단품….xlsx)가 없습니다. 「지우기」 후 다시 올려 주세요.');
        var got = await Promise.all([bytes('src', pf.ec.path), bytes('out', pf.sb.path)]);
        var ec = core.parseEcount(await readAny(got[0], pf.ec.path)), sb = core.parseSabang(await readAny(got[1], pf.sb.path));
        var m = core.match(sb, ec.items);
        calc = { id: b.id, sb: sb, plan: core.plan(sb, m), ecItems: ec.items.length, sbRows: sb.rows, sbFile: pf.sb.path, sbAt: pf.sb.uploaded };
      } catch (x) { calc = { id: b.id, error: x.message || String(x) }; }
      finally { calcBusy = false; calcKey = key; }
      if (cur && cur.id === b.id) drawDetail();
    }
    function save(blob, name) {
      var url = URL.createObjectURL(blob), a = document.createElement('a');
      a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(url); }, 30000);
    }
    var csvBlob = function (aoa) { return new Blob(['﻿' + core.toCsv(aoa)], { type: 'text/csv;charset=utf-8' }); };

    async function newUpload(file) {
      if (!file) return;
      if (!/\.(xlsx|xls)$/i.test(file.name)) return say('엑셀 파일(.xlsx)만 올릴 수 있습니다.');
      var buf = await file.arrayBuffer(), n;
      try { n = core.parseEcount(await readAny(buf, file.name)).items.length; }
      catch (x) { return say((x.message || x) + ' 이카운트에서 받은 당일 재고변동표를 그대로 올려 주세요.'); }
      var busy = list.filter(function (b) { return ['so_uploaded', 'so_fetched', 'so_approved'].indexOf(b.stage) >= 0; })[0];
      if (busy && !confirm('아직 끝나지 않은 기록 「' + busy.id + '」(' + LABEL[busy.stage] + ')이 있습니다.\n그래도 새로 올릴까요? (같은 재고를 두 번 반영하지 않도록 앞 기록을 먼저 끝내거나 지우는 것이 안전합니다)')) return;
      var t = new Date(), base = '품절_' + t.getFullYear() + String(t.getMonth() + 1).padStart(2, '0') + String(t.getDate()).padStart(2, '0'), id = base;
      for (var i = 2; list.some(function (b) { return b.id === id; }); i++) id = base + '_' + i;
      var ext = /\.xls$/i.test(file.name) ? 'xls' : 'xlsx';
      await api('/api/batches', { method: 'POST', json: { id: id, kind: 'soldout' } });
      await api('/api/files/' + encodeURIComponent(id) + '/src/' + encodeURIComponent('재고변동표_' + id + '.' + ext), { method: 'PUT', body: buf });
      await api('/api/batches/' + encodeURIComponent(id) + '/stage', { method: 'POST', json: { to: 'so_uploaded', from: 'uploading', uploader: H.uploadId, note: '재고변동표 ' + n + '품목 (' + file.name.slice(0, 60) + ')' } });
      say('재고변동표 ' + n + '품목을 올렸습니다. 미니PC가 사방넷 자료를 받아 옵니다.', 'ok');
      await H.reload(); await openOne(id);
    }
    async function approve() {
      if (!calc || !calc.plan || calc.id !== cur.id) return;
      var p = calc.plan, c = p.counts, nA = p.apply.length;
      if (!nA) return;
      if (!confirm('「' + cur.id + '」\n사방넷 현재고를 ' + nA + '줄 낮춥니다 (품절 ' + c.soldout + ' · 수량 감소 ' + c.down + ').\n재입고·증가 ' + c.up + '줄과 확인 필요 ' + c.check + '줄은 반영하지 않습니다.\n\n미니PC가 이 목록 그대로 사방넷에 올리고 다시 조회해 대조합니다. 진행할까요?')) return;
      await H.loadLib(XLSX_LIB);
      var X = root.XLSX, wb = X.utils.book_new();
      X.utils.book_append_sheet(wb, X.utils.aoa_to_sheet(core.buildOutputAoa(calc.sb, p.apply)), '사방넷단품대량수정');
      var xbuf = X.write(wb, { bookType: 'xlsx', type: 'array' });
      for (var f of (cur.files || [])) if (f.area === 'src' && f.path.indexOf(APPROVED_DIR) === 0) await api('/api/files/' + bid() + '/src/' + enc(f.path), { method: 'DELETE' });
      await api('/api/files/' + bid() + '/src/' + enc(APPROVED_DIR + '품절반영_' + cur.id + '.xlsx'), { method: 'PUT', body: xbuf });
      await api('/api/files/' + bid() + '/src/' + enc(APPROVED_DIR + '품절반영_목록_' + cur.id + '.csv'), { method: 'PUT', body: csvBlob(core.listAoa(p)) });
      await api('/api/batches/' + bid() + '/stage', { method: 'POST', json: { to: 'so_approved', from: 'so_fetched', uploader: H.uploadId, note: '품절 ' + c.soldout + ' · 수량 감소 ' + c.down + ' 반영 승인 (재입고·증가 ' + c.up + ' · 확인 필요 ' + c.check + ' 은 반영 안 함)' } });
      say('품절 승인했습니다. 미니PC가 사방넷에 반영합니다.', 'ok');
      await H.reload(); await openOne(cur.id);
    }
    async function act(a) {
      if (a === 'all') { open.all = true; return drawList(); }
      if (!cur) return;
      if (a === 'approve') return approve();
      if (a === 'dlList') return calc && calc.plan && save(csvBlob(core.listAoa(calc.plan)), '품절판정_목록_' + cur.id + '.csv');
      if (a === 'retry') {
        if (!confirm('「' + cur.id + '」\n미니PC가 사방넷 단품 자료를 새로 받아 처음부터 다시 판정합니다. 진행할까요?')) return;
        await api('/api/batches/' + bid() + '/stage', { method: 'POST', json: { to: 'so_uploaded', from: 'needs_fix', uploader: H.uploadId, note: '처음부터 다시' } });
      }
      if (a === 'stop') {
        var why = prompt('「' + cur.id + '」 미니PC 작업을 멈춥니다. 이유를 적어 주세요 (비워도 됨).' + (cur.stage === 'so_approved' ? '\n※ 사방넷 반영 도중이면 일부만 반영됐을 수 있습니다.' : ''));
        if (why === null) return;
        await api('/api/batches/' + bid() + '/stop', { method: 'POST', json: { from: cur.stage, reason: why } });
      }
      if (a === 'del') {
        var done = ['so_done', 'needs_fix'].indexOf(cur.stage) >= 0 && (cur.history || []).some(function (h) { return h.to === 'so_approved'; });
        if (prompt('「' + cur.id + '」 기록과 파일을 지웁니다.' + (done ? '\n(사방넷에 이미 반영한 수량은 그대로 남습니다)' : '') + '\n지우려면 「삭제」라고 적어 주세요.') !== '삭제') return;
        await api('/api/batches/' + bid() + '?force=1', { method: 'DELETE' });
        cur = null; await H.reload(); drawDetail(); return say('지웠습니다.', 'ok');
      }
      await H.reload(); if (cur) await openOne(cur.id);
    }
    el.addEventListener('click', function (e) {
      var t = e.target.closest('button'); if (!t || !el.contains(t)) return;
      var run = function (p) { Promise.resolve(p).catch(function (x) { say(x.message || String(x)); H.reload().catch(function () {}); }); };
      if (t.id === 'soNew') return $('#soFile').click();
      if (t.dataset.so) return run(openOne(t.dataset.so));
      if (t.dataset.sofold) { var k = t.dataset.sofold; open[k] = t.getAttribute('aria-expanded') !== 'true'; return drawDetail(); }
      if (t.dataset.sofile) { var a = t.dataset.sofile.split('|'); return run(bytes(a[0], a.slice(1).join('|')).then(function (buf) { save(new Blob([buf]), a.slice(1).join('|').split('/').pop()); })); }
      if (t.dataset.soact) { t.disabled = true; return run(act(t.dataset.soact).finally(function () { t.disabled = false; })); }
    });
    $('#soFile').addEventListener('change', function (e) {
      var f = e.target.files[0]; e.target.value = '';
      newUpload(f).catch(function (x) { say(x.message || String(x)); H.reload().catch(function () {}); });
    });
    drawList(); drawDetail();
    return {
      // 주 화면이 차수 목록을 새로 받을 때마다 부름
      setList: function (bs) {
        list = bs.slice().sort(function (a, b) { return String(b.createdAt).localeCompare(String(a.createdAt)); });
        drawList();
        if (cur) { var s = list.filter(function (b) { return b.id === cur.id; })[0]; if (!s) { cur = null; drawDetail(); } else if (s.updatedAt !== cur.updatedAt) openOne(cur.id, true).catch(function () {}); }
      },
      waiting: function () { return list.filter(function (b) { return b.stage === 'so_fetched' || b.stage === 'needs_fix'; }).length; }
    };
  }

  var api = { core: core, mount: mount };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.SabangSoldout = api;
})(typeof window !== 'undefined' ? window : globalThis);
