/* 사방넷 [쇼핑몰별별도정보관리 > 대량등록] 파일 만들기 — 계산 엔진
 * 엠디팀 구글 시트(엶_B참고 '쇼핑몰별 별도 정보관리'·'바이마')의 수식을 규칙 표로 옮긴 것.
 * 규칙은 사방넷 자동화 서버에 저장(몰 규칙·브랜드·바이마 분류). 화면(sabang-auto.html)과 node 시험이 같이 씀.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.SabangExtra = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  // 대상(조건) — 엑셀에 보이는 글자 그대로
  const CONDS = {
    '': '없음',
    all: '전체',
    kids: '키즈 상품',
    kids_not_women: '키즈 상품(키즈 여성 제외)',
    kids_women: '키즈 여성 상품',
    old_season: '2년 넘은 시즌·N주년 상품(이번 달 기준)',
  };
  // 끝자리
  const ROUNDS = { round: '원 단위 반올림', roundup: '원 단위 올림', r10: '10원 반올림', c100: '100원 올림' };
  // 상품명 형식에 쓸 수 있는 칸
  const FIELDS = {
    '상품명': '사방넷 상품명 그대로',
    '시즌뺀상품명': '앞의 시즌(26FW 등)·N주년을 뺀 상품명',
    '영문브랜드': '브랜드표 영문 표기 (예: [CP COMPANY])',
    '국문브랜드': '브랜드표 국문 표기 (예: [CP 컴퍼니])',
    '시즌': '모델명 앞의 시즌 (예: 26FW)',
    '모델명': '모델명에서 시즌을 뺀 것',
    '바이마분류': '바이마 분류 한글 (예: 여성 패딩)',
    '바이마분류_일본어': '바이마 분류 일본어 (예: レディース ダウンジャケット)',
  };
  const SEASON_RE = /^(?:\d{2}(?:SS|FW)|\d+주년)/;

  // 상품명 50바이트 제한 (12-22 사장님: GS shop·필웨이. 한글 2·영문 1). 넘을 때만 아래 순서로 줄임 — 품번(끝 영문·숫자)·앞 [브랜드]·키즈/키즈 여성은 안 건드림
  //  ① 꾸밈 낱말 빼기: 와펜 → 패치 → 고글 → 로고 → 자수 순 (「로고패치」처럼 붙은 것도)
  //  ② 나머지 설명 낱말 빼기: 앞에서 둘째 것부터 (상품 종류·색상 = 끝 두 낱말은 남김, 첫 낱말은 맨 나중에)
  //  ③ 영문 스타일명(대문자 낱말, 예: ELIZAVETA) 빼기 → ④ 앞 시즌(26FW)·N주년 빼기 → ⑤ 색상명 빼기(뒤의 것부터) → ⑥ 남은 설명 빼기 → ⑦ 그래도 길면 끝을 자르고 경고
  const NAME_FILLERS = ['와펜', '패치', '고글', '로고', '자수', '색상']; // 12-10 사장님이 정한 순서, 「색상」은 12-22 추가
  // 색상명(12-22 사장님 「색상」) — 시즌까지 빼도 길 때 뺌. mall_extra.py COLOR_WORD 와 같음
  const COLOR_WORD = /^(?:다크|라이트|미디엄|딥|페일|오프|초크|더스티|아카이브|비스코티|플린트|리드|문|모스|나이트|아가베|컬리지에이트|던|와일드)*(?:블랙|화이트|네이비|브라운|그레이|카멜|베이지|핑크|그린|블루|레드|옐로우|오렌지|퍼플|바이올렛|라벤더|카키|아이보리|크림|에크루|샌드|실버|골드|버건디|와인|탄|코냑|체스넛|차콜|인디고|민트|라임|올리브|머스타드|누드|마린|틸|앤트러사이트|파르마|누아제트|팔로마|클라우드버스트|나인아이언|캐슬락|아이시클|피트|마롱글라세|폴른록)(?:(?:다크|라이트|미디엄|딥|페일|오프|초크|더스티|아카이브|비스코티|플린트|리드|문|모스|나이트|아가베|컬리지에이트|던|와일드)*(?:블랙|화이트|네이비|브라운|그레이|카멜|베이지|핑크|그린|블루|레드|옐로우|오렌지|퍼플|바이올렛|라벤더|카키|아이보리|크림|에크루|샌드|실버|골드|버건디|와인|탄|코냑|체스넛|차콜|인디고|민트|라임|올리브|머스타드|누드|마린|틸|앤트러사이트|파르마|누아제트|팔로마|클라우드버스트|나인아이언|캐슬락|아이시클|피트|마롱글라세|폴른록))*(?:멜란지|라이트워시|톤)?(?:\/(?:다크|라이트|미디엄|딥|페일|오프|초크|더스티|아카이브|비스코티|플린트|리드|문|모스|나이트|아가베|컬리지에이트|던|와일드)*(?:블랙|화이트|네이비|브라운|그레이|카멜|베이지|핑크|그린|블루|레드|옐로우|오렌지|퍼플|바이올렛|라벤더|카키|아이보리|크림|에크루|샌드|실버|골드|버건디|와인|탄|코냑|체스넛|차콜|인디고|민트|라임|올리브|머스타드|누드|마린|틸|앤트러사이트|파르마|누아제트|팔로마|클라우드버스트|나인아이언|캐슬락|아이시클|피트|마롱글라세|폴른록)(?:(?:다크|라이트|미디엄|딥|페일|오프|초크|더스티|아카이브|비스코티|플린트|리드|문|모스|나이트|아가베|컬리지에이트|던|와일드)*(?:블랙|화이트|네이비|브라운|그레이|카멜|베이지|핑크|그린|블루|레드|옐로우|오렌지|퍼플|바이올렛|라벤더|카키|아이보리|크림|에크루|샌드|실버|골드|버건디|와인|탄|코냑|체스넛|차콜|인디고|민트|라임|올리브|머스타드|누드|마린|틸|앤트러사이트|파르마|누아제트|팔로마|클라우드버스트|나인아이언|캐슬락|아이시클|피트|마롱글라세|폴른록))*(?:멜란지|라이트워시|톤)?)*$/;
  const FILLER_ONLY = new RegExp('^(?:' + NAME_FILLERS.join('|') + ')+$');
  const isStyle = (w) => /^[A-Z][A-Z'&.\-]*$/.test(w);
  const nameBytes = (s) => Array.from(s).reduce((a, ch) => a + (ch.codePointAt(0) < 128 ? 1 : 2), 0);
  const cutBytes = (s, max) => { while (nameBytes(s) > max) s = s.slice(0, -1); return s.trim(); };
  function shortenName(name, max) {
    const src = String(name || '').replace(/\s+/g, ' ').trim();
    if (!max || nameBytes(src) <= max) return { text: src, steps: [] };
    const head = (src.match(/^(?:\[[^\]]*\]\s*)+/) || [''])[0].trim(); // 앞의 [브랜드] 는 그대로 둠
    const t = src.slice(head.length).trim().split(' '), steps = [], pre = head ? [head] : [];
    while (t.length && (t[0] === '키즈' || (t[0] === '여성' && pre[pre.length - 1] === '키즈'))) pre.push(t.shift());
    let j = t.length;
    while (j > 0 && /^[A-Za-z0-9/\-.+]+$/.test(t[j - 1])) j--;
    let model = t.slice(j), desc = t.slice(0, j);
    if (!/\d/.test(model.join(' '))) { model = []; desc = t.slice(); }
    let seas = [];
    if (desc.length && /^(?:\d{2}(?:SS|FW)|\d+주년)$/.test(desc[0])) seas = [desc.shift()];
    const gen = desc.length && desc[0] === '여성' ? [desc.shift()] : [];   // 12-10 남여공용 여성 상품(26FW 여성 …): 「여성」은 안 뺌
    const join = () => pre.concat(seas, gen, desc, model).join(' ');
    const long = () => nameBytes(join()) > max;
    // ① 꾸밈 낱말
    const gone = [];
    for (const f of NAME_FILLERS) {
      for (let i = 0; i < desc.length && long(); ) {
        if (FILLER_ONLY.test(desc[i]) && desc[i].includes(f)) { gone.push(desc[i]); desc.splice(i, 1); } else i++;
      }
      if (!long()) break;
    }
    if (gone.length) steps.push(`꾸밈 낱말 뺌(${gone.join(', ')})`);
    // ② 나머지 설명 낱말 (영문 스타일명은 ③에서)
    let cut = 0;
    for (;;) {
      if (!long()) break;
      const ko = desc.map((w, i) => (isStyle(w) ? -1 : i)).filter((i) => i >= 0);
      if (ko.length <= 2) break;
      desc.splice(ko.length > 3 ? ko[1] : ko[0], 1); cut++;
    }
    if (cut) steps.push(`설명 ${cut}낱말 뺌`);
    // ③ 영문 스타일명
    if (long()) {
      const d2 = desc.filter((w) => !isStyle(w));
      if (d2.length !== desc.length) { desc = d2; steps.push('영문 이름 뺌'); }
    }
    // ④ 시즌
    if (seas.length && long()) { seas = []; steps.push('시즌 뺌'); }
    // ⑤ 색상명
    const colors = [];
    for (let i = desc.length - 1; i >= 0; i--) {
      if (long() && COLOR_WORD.test(desc[i])) colors.unshift(...desc.splice(i, 1));
    }
    if (colors.length) steps.push(`색상명 뺌(${colors.join(', ')})`);
    // 품번이 잘리지 않게, 남은 설명 낱말을 앞에서부터 마저 뺌
    let more = 0;
    while (model.length && desc.length && long()) { desc.shift(); more++; }
    if (more) steps.push(`남은 설명 ${more}낱말 뺌`);
    if (long()) { steps.push('끝을 자름'); return { text: cutBytes(join(), max), steps, cut: true }; }
    return { text: join(), steps };
  }
  const SEASON_START = { SS: 3, FW: 9 }; // 시즌 시작월

  const toNum = (v) => {
    if (typeof v === 'number') return v;
    const s = String(v ?? '').replace(/[,\s']/g, '').replace(/원$/, '');
    return s === '' ? NaN : Number(s);
  };
  // 정수 원 기준 계산 (소수 오차 방지: 배수를 10000배 정수로)
  function priceOf(base, mult, how) {
    const m = Math.round(Number(mult) * 10000);
    const raw = (base * m) / 10000;              // 정확한 값 (base 정수, m 정수)
    const fix = Math.round(raw * 1e6) / 1e6;     // 2진수 오차 정리
    if (how === 'roundup') return Math.ceil(fix - 1e-9);
    if (how === 'c100') return Math.ceil(fix / 100 - 1e-9) * 100;
    if (how === 'r10') return Math.round(fix / 10) * 10;
    return Math.round(fix);                       // round: 시트 ROUND(x,0)과 같음(양수)
  }

  function condOk(cond, name, today) {
    if (!cond) return false;
    if (cond === 'all') return true;
    if (cond === 'kids') return name.includes('키즈');
    if (cond === 'kids_not_women') return name.includes('키즈') && !/키즈\s+여성/.test(name);
    if (cond === 'kids_women') return /키즈\s+여성/.test(name);
    if (cond === 'old_season') {
      // N주년 상품은 항상. 시즌 상품은 시즌 시작월(SS=3월, FW=9월)부터 이번 달까지 24개월이 넘으면 (사장님 12-02: 오늘 월 기준 2년 초과)
      if (/^\d+주년\s+/.test(name)) return true;
      const m = name.match(/^(\d{2})(SS|FW)\s+/);
      if (!m) return false;
      const t = today || new Date();
      const months = (t.getFullYear() - (2000 + Number(m[1]))) * 12 + (t.getMonth() + 1) - (m[2] === 'SS' ? SEASON_START.SS : SEASON_START.FW);
      return months > 24;
    }
    return false;
  }

  function indexRules(rules) {
    const brands = new Map();
    for (const b of rules.brands || []) if (b && b.name) brands.set(String(b.name).trim(), b);
    const cats = new Map();
    for (const c of rules.buymaCats || []) if (c && c.sb) cats.set(String(c.sb).replace(/\s+/g, ' ').trim(), c);
    return { brands, cats };
  }

  // 상품명 형식 채우기. 빠진 값이 있으면 { missing: '이유' }
  function fill(tpl, ctx) {
    let missing = null;
    const out = String(tpl).replace(/\{([^{}]+)\}/g, (all, k) => {
      const v = ctx[k];
      if (v === undefined) { missing = missing || `모르는 칸 {${k}}`; return ''; }
      if (v === null) { missing = missing || ctx._why[k] || `{${k}} 값 없음`; return ''; }
      return v;
    });
    return { text: out.replace(/\s+/g, ' ').trim(), missing };
  }

  /** 상품 1개 → { malls: {몰: {판매가, 상품명, 인증번호}}, warns: [] } */
  function buildOne(p, rules, idx, today) {
    const res = {}, warns = [];
    const rawName = String(p.상품명 || '').trim();
    const brandName = String(p.브랜드명 || '').trim();
    const base = toNum(p.판매가);
    const b = idx.brands.get(brandName);
    // 12-16 사장님: 브랜드별 「상품명 앞 문구」(예: 드래곤 디퓨전 [공식], 바이마 [公式]) — 모든 몰에서 맨 앞. 아래 계산은 문구를 뗀 이름으로 함
    const pre = String((b && b.pre) || '').trim();
    const hasPre = !!pre && rawName.startsWith(pre);
    const name = hasPre ? rawName.slice(pre.length).trim() : rawName;
    const model = String(p.모델명 || '').trim();
    const seasonM = model.match(SEASON_RE);
    const catKey = String(p.상품분류 || '').replace(/\s+/g, ' ').trim();
    const cat = catKey ? idx.cats.get(catKey) : null;
    const ctxBase = {
      '상품명': name,
      '시즌뺀상품명': name.replace(new RegExp(SEASON_RE.source + '\\s+'), '').trim(),
      '영문브랜드': b && b.en ? b.en : null,
      '국문브랜드': b && b.ko ? b.ko : null,
      '시즌': seasonM ? seasonM[0] : '',
      '모델명': model ? model.replace(new RegExp(SEASON_RE.source + '\\s*'), '').trim() : null,
      '바이마분류': cat && cat.buyma ? cat.buyma : null,
      '바이마분류_일본어': cat && cat.ja ? cat.ja : null,
      _why: {
        '영문브랜드': `브랜드표에 「${brandName}」 영문 표기가 없음`,
        '국문브랜드': `브랜드표에 「${brandName}」 국문 표기가 없음`,
        '모델명': '입력에 모델명이 없음',
        '바이마분류': catKey ? `바이마 분류표에 「${catKey}」가 없음` : '입력에 상품분류가 없음',
        '바이마분류_일본어': catKey ? (cat ? `바이마 분류표 「${catKey}」에 일본어가 없음` : `바이마 분류표에 「${catKey}」가 없음`) : '입력에 상품분류가 없음',
      },
    };
    for (const r of rules.malls || []) {
      if (!r || !r.use || !r.mall) continue;
      const cell = {};
      let skip = null;
      if (r.minBase && base < r.minBase) { warns.push(`${r.mall}: 판매가 ${base.toLocaleString('ko-KR')}원이 하한 ${Number(r.minBase).toLocaleString('ko-KR')}원보다 낮아 뺌`); continue; }
      if (r.mult) cell['판매가'] = priceOf(base, r.mult, r.round || 'round');
      if (r.nameTpl && condOk(r.nameCond, name, today)) {
        const noBrand = (r.noBrand || []).includes(brandName);
        const ctx = noBrand ? { ...ctxBase, '영문브랜드': '', '국문브랜드': '' } : ctxBase;
        const f = fill(r.nameTpl, ctx);
        if (f.missing) {
          // 12-03 Codex #11: 상품명만 못 만들면 가격·인증번호는 넣고 상품명만 비움. 일본어 상품명 몰(바이마)은 몰 전체를 뺌.
          if (/_일본어/.test(r.nameTpl)) skip = f.missing;
          else warns.push(`${r.mall}: ${f.missing} → 상품명은 비워 둠(가격·인증번호만 넣음). 브랜드표에 추가 후 다시 만들거나 승인 전에 확인`);
        }
        else {
          let t = f.text;
          for (const [from, to] of r.replace || []) if (from) t = t.split(from).join(to ?? '');
          cell['상품명'] = t.replace(/\s+/g, ' ').trim();
        }
      }
      if (pre) {
        // 상품명 규칙이 있는 몰은 그 결과 앞에, 없는 몰은 사방넷 상품명에 문구가 아직 없을 때만 넣음
        const tag = /_일본어/.test(r.nameTpl || '') && cell['상품명'] != null ? String(b.preJa || pre).trim() : pre;
        if (cell['상품명'] != null) cell['상품명'] = `${tag} ${cell['상품명']}`;
        else if (!hasPre) cell['상품명'] = `${pre} ${name}`;
      }
      if (r.maxLen) {
        // 상품명을 따로 안 넣는 몰은 사방넷 상품명 그대로가 나가므로, 길 때만 줄인 상품명을 넣음
        const cur = cell['상품명'] != null ? cell['상품명'] : rawName;
        if (nameBytes(cur) > r.maxLen) {
          const s = shortenName(cur, r.maxLen);
          cell['상품명'] = s.text;
          if (s.cut) warns.push(`${r.mall}: 상품명이 ${r.maxLen}바이트를 넘어 줄여도 안 들어가 끝을 잘랐음(${nameBytes(cur)}바이트) → 승인 전에 확인`);
        }
      }
      if (r.certVal && condOk(r.certCond, name, today)) cell['인증번호'] = r.certVal;
      if (skip) { warns.push(`${r.mall}: ${skip} → 이 몰은 뺌`); continue; }
      if (Object.keys(cell).length) res[r.mall] = cell;
    }
    return { malls: res, warns };
  }

  /** 상품 목록 → 몰별 행 */
  function build(items, rules, today) {
    const idx = indexRules(rules);
    const byMall = {}, warns = [];
    for (const p of items) {
      const { malls, warns: w } = buildOne(p, rules, idx, today);
      for (const x of w) warns.push({ code: p.품번코드, text: x });
      for (const [mall, cell] of Object.entries(malls)) (byMall[mall] = byMall[mall] || []).push({ code: p.품번코드, ...cell });
    }
    // 규칙 표 순서대로
    const order = (rules.malls || []).map((m) => m.mall);
    const malls = Object.keys(byMall).sort((a, b) => order.indexOf(a) - order.indexOf(b));
    return { malls, byMall, warns };
  }

  /** 입력 행(머리글 객체 배열) 정리: 머리글은 이름으로 찾음 */
  const INPUT_HEAD = ['품번코드', '상품명', '브랜드명', '판매가', '상품분류', '모델명'];
  function readItems(rows) {
    const items = [], errs = [];
    rows.forEach((r, i) => {
      const g = (k) => { for (const key of Object.keys(r)) if (String(key).split('\n')[0].replace(/\s/g, '') === k) return r[key]; return undefined; };
      let code = String(g('품번코드') ?? '').trim().replace(/\.0$/, '');
      if (!code) return;
      const name = String(g('상품명') ?? '').trim(), brand = String(g('브랜드명') ?? '').trim(), price = toNum(g('판매가'));
      if (!name || !brand || !(price > 0)) { errs.push(`${i + 2}행 ${code}: 상품명·브랜드명·판매가 중 빈 값이나 숫자 아닌 값이 있어 뺌`); return; }
      items.push({ 품번코드: code, 상품명: name, 브랜드명: brand, 판매가: Math.round(price), 상품분류: String(g('상품분류') ?? '').trim(), 모델명: String(g('모델명') ?? '').trim() });
    });
    const seen = new Set();
    for (const it of items) { if (seen.has(it.품번코드)) errs.push(`품번코드 ${it.품번코드}가 두 번 있음 (둘 다 들어감, 확인 필요)`); seen.add(it.품번코드); }
    return { items, errs };
  }

  /** 규칙 검사 (서버도 같은 기준으로 다시 검사) */
  function checkRules(r) {
    const e = [];
    if (!r || !Array.isArray(r.malls) || !Array.isArray(r.brands) || !Array.isArray(r.buymaCats)) return ['규칙 형식이 아닙니다'];
    const names = new Set();
    r.malls.forEach((m, i) => {
      const at = `몰규칙 ${i + 2}행(${m.mall || '이름 없음'})`;
      if (!m.mall) e.push(`${at}: 쇼핑몰 이름이 비었습니다`);
      if (names.has(m.mall)) e.push(`${at}: 같은 쇼핑몰이 두 번 있습니다`); names.add(m.mall);
      if (m.mult != null && !(m.mult >= 0.1 && m.mult <= 5)) e.push(`${at}: 판매가 배수는 0.1~5 사이여야 합니다`);
      if (m.round && !ROUNDS[m.round]) e.push(`${at}: 끝자리 값이 목록에 없습니다`);
      if (m.nameCond && !(m.nameCond in CONDS)) e.push(`${at}: 상품명 대상 값이 목록에 없습니다`);
      if (m.certCond && !(m.certCond in CONDS)) e.push(`${at}: 인증번호 대상 값이 목록에 없습니다`);
      if (m.nameTpl) {
        for (const k of (m.nameTpl.match(/\{([^{}]+)\}/g) || [])) if (!(k.slice(1, -1) in FIELDS)) e.push(`${at}: 상품명 형식의 ${k}는 쓸 수 없는 칸입니다`);
        if (!m.nameCond) e.push(`${at}: 상품명 형식이 있으면 상품명 대상도 골라야 합니다`);
      }
      if (m.maxLen != null && !(Number.isInteger(m.maxLen) && m.maxLen >= 10 && m.maxLen <= 200)) e.push(`${at}: 상품명 최대 글자수는 10~200 사이 정수여야 합니다`);
      if (m.certVal && !m.certCond) e.push(`${at}: 인증번호 값이 있으면 인증번호 대상도 골라야 합니다`);
      if (m.use && !m.mult && !m.nameTpl && !m.certVal && !m.maxLen) e.push(`${at}: 사용(Y)인데 넣을 값(배수·상품명·글자수 제한·인증번호)이 하나도 없습니다`);
    });
    const bn = new Set();
    r.brands.forEach((b, i) => { if (!b.name) e.push(`브랜드 ${i + 2}행: 사방넷 브랜드명이 비었습니다`); else if (bn.has(b.name)) e.push(`브랜드 ${i + 2}행: 「${b.name}」이 두 번 있습니다`); bn.add(b.name); });
    const cn = new Set();
    r.buymaCats.forEach((c, i) => { if (!c.sb) e.push(`바이마분류 ${i + 2}행: 사방넷 상품분류가 비었습니다`); else if (cn.has(c.sb)) e.push(`바이마분류 ${i + 2}행: 「${c.sb}」가 두 번 있습니다`); cn.add(c.sb); });
    return e;
  }

  // ---- 규칙 ↔ 엑셀 행 ----
  const MALL_COLS = ['쇼핑몰(사방넷 이름)', '사용', '판매가 배수', '끝자리', '판매가 하한', '상품명 대상', '상품명 형식', '바꿀 말', '브랜드 안 붙이는 브랜드', '인증번호 대상', '인증번호 값', '메모', '상품명 최대 글자수'];
  const OPTIONAL_COLS = ['상품명 최대 글자수', '상품명 앞 문구', '바이마 앞 문구']; // 12-10 추가: 옛 규칙 엑셀에는 없어도 됨
  const BRAND_COLS = ['사방넷 브랜드명', '영문 표기', '국문 표기', '상품명 앞 문구', '바이마 앞 문구'];
  const CAT_COLS = ['사방넷 상품분류', '바이마 분류', '바이마 분류(일본어)'];
  const keyOf = (obj, label) => { for (const [k, v] of Object.entries(obj)) if (v === label) return k; return null; };
  function mallToRow(m) {
    return [m.mall, m.use ? 'Y' : 'N', m.mult ?? '', ROUNDS[m.round] || '', m.minBase || '', CONDS[m.nameCond || ''] === '없음' ? '' : CONDS[m.nameCond] || '',
      m.nameTpl || '', (m.replace || []).map(([a, b]) => `${a}>${b}`).join('; '), (m.noBrand || []).join(', '),
      m.certCond ? CONDS[m.certCond] : '', m.certVal || '', m.memo || '', m.maxLen || ''];
  }
  function rowToMall(row, at, errs) {
    const s = (i) => String(row[i] ?? '').trim();
    if (!s(0)) return null;
    const m = { mall: s(0), use: /^(y|yes|o|사용|예)$/i.test(s(1)) };
    if (s(2)) { const v = toNum(s(2)); if (isNaN(v)) errs.push(`${at}: 판매가 배수 「${s(2)}」가 숫자가 아닙니다`); else m.mult = v; }
    if (s(3)) { const k = keyOf(ROUNDS, s(3)); if (!k) errs.push(`${at}: 끝자리 「${s(3)}」는 목록에 없습니다 (${Object.values(ROUNDS).join(' / ')})`); else m.round = k; }
    if (s(4)) { const v = toNum(s(4)); if (isNaN(v)) errs.push(`${at}: 판매가 하한이 숫자가 아닙니다`); else m.minBase = v; }
    if (s(5)) { const k = keyOf(CONDS, s(5)); if (k === null) errs.push(`${at}: 상품명 대상 「${s(5)}」는 목록에 없습니다`); else m.nameCond = k; }
    if (s(6)) m.nameTpl = s(6);
    if (s(7)) m.replace = s(7).split(/[;\n]/).map((x) => x.trim()).filter(Boolean).map((x) => { const i = x.indexOf('>'); if (i < 0) { errs.push(`${at}: 바꿀 말 「${x}」에 > 가 없습니다 (예: 키즈 여성>*키즈)`); return null; } return [x.slice(0, i).trim(), x.slice(i + 1).trim()]; }).filter(Boolean);
    if (s(8)) m.noBrand = s(8).split(/[,，\n]/).map((x) => x.trim()).filter(Boolean);
    if (s(9)) { const k = keyOf(CONDS, s(9)); if (k === null) errs.push(`${at}: 인증번호 대상 「${s(9)}」는 목록에 없습니다`); else m.certCond = k; }
    if (s(10)) m.certVal = s(10);
    if (s(11)) m.memo = s(11);
    if (s(12)) { const v = toNum(s(12)); if (!Number.isInteger(v)) errs.push(`${at}: 상품명 최대 글자수 「${s(12)}」가 정수가 아닙니다`); else m.maxLen = v; }
    return m;
  }

  return { CONDS, ROUNDS, FIELDS, INPUT_HEAD, MALL_COLS, OPTIONAL_COLS, NAME_FILLERS, shortenName, BRAND_COLS, CAT_COLS, priceOf, condOk, build, buildOne, indexRules, readItems, checkRules, mallToRow, rowToMall, toNum };
});
