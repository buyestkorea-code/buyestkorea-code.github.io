/* 내 업무 대시보드 — 반복·밀림 계산(화면과 무관한 부분). 브라우저: window.MD, node: module.exports */
(function(root){
  // 법정공휴일 2026~2027 (index.html 의 KR_HOLIDAYS 와 같은 값)
  var HOL = ('2026-01-01 2026-02-16 2026-02-17 2026-02-18 2026-03-01 2026-03-02 2026-05-05 2026-05-24 2026-05-25 2026-06-06 ' +
    '2026-08-15 2026-08-17 2026-09-24 2026-09-25 2026-09-26 2026-10-03 2026-10-05 2026-10-09 2026-12-25 ' +
    '2027-01-01 2027-02-06 2027-02-07 2027-02-08 2027-02-09 2027-03-01 2027-05-05 2027-05-13 2027-06-06 ' +
    '2027-08-15 2027-08-16 2027-09-14 2027-09-15 2027-09-16 2027-10-03 2027-10-04 2027-10-09 2027-10-11 2027-12-25 2027-12-27').split(' ');
  function parse(s){ return new Date(s + 'T00:00:00Z'); }
  function fmt(d){ return d.toISOString().slice(0,10); }
  function add(s, n){ var d = parse(s); d.setUTCDate(d.getUTCDate() + n); return fmt(d); }
  function kstToday(){ return new Date(Date.now() + 9*3600e3).toISOString().slice(0,10); }

  // item: {rep:'once'|'daily'|'weekly'|'monthly'|'last', days:[0-6], dom, date, weekend, created}
  function isDue(item, day, vacations){
    if(item.created && day < item.created) return false;
    if(item.rep === 'once') return day === (item.date || item.created);
    var d = parse(day), wd = d.getUTCDay(), off = HOL.indexOf(day) > -1 || (vacations || []).indexOf(day) > -1;
    if(item.rep === 'monthly' || item.rep === 'last'){
      var last = parse(add(day.slice(0,8) + '01', 40).slice(0,8) + '01'); last.setUTCDate(0);
      var want = item.rep === 'last' ? last.getUTCDate() : Math.min(Number(item.dom) || 1, last.getUTCDate());
      return d.getUTCDate() === want;   // 월 업무는 공휴일이어도 그 날짜에 띄운다
    }
    if(off) return false;
    if(item.rep === 'weekly') return (item.days || []).indexOf(wd) > -1;
    return item.weekend ? true : (wd >= 1 && wd <= 5);
  }

  // 오늘보다 전에 놓친 가장 오래된 날짜(그 뒤에 한 번이라도 체크했으면 해제). 최대 30일.
  function lateSince(item, today, checks, vacations){
    var found = null;
    for(var i = 1; i <= 30; i++){
      var day = add(today, -i), c = checks[item.id + ':' + day];
      if(c && c.done) break;
      if(isDue(item, day, vacations)) found = day;
    }
    return found;
  }

  // 그날 화면에 올릴 업무: 오늘이 해당일이거나, 밀렸거나, 오늘 체크한 것
  function todayState(item, today, checks, vacations){
    var c = checks[item.id + ':' + today], done = !!(c && c.done), due = isDue(item, today, vacations);
    var late = done ? null : lateSince(item, today, checks, vacations);
    return { show: due || done || !!late, done: done, late: late, check: c || null };
  }

  var MD = { add:add, kstToday:kstToday, isDue:isDue, lateSince:lateSince, todayState:todayState };
  if(typeof module !== 'undefined' && module.exports) module.exports = MD; else root.MD = MD;
})(this);
