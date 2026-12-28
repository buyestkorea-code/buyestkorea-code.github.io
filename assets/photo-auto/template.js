/* 상품정보 기본양식 엑셀 생성기 (서식 포함: ExcelJS)
 * 한 장짜리 시트: 기존 '기본틀'(서버 자동등록 칸 위치 D6~D11, D17~F18, D20~H23)을 그대로 두고,
 * 그 아래에 사진 자동화용 항목(상세 정보·추가 항목)을 이어 붙이고, 오른쪽 J~L열에 참고 메뉴 목록을 둔다.
 * 읽기는 register.js 의 parseInfoWorkbook 이 같은 칸 규칙으로 처리한다.
 */
(function(root){
'use strict';
var REF={"J3":"메뉴카테고리","J4":"WOMEN","J5":"WOMEN > 의류 카테고리","J6":"WOMEN > 의류 카테고리 > 티셔츠","J7":"WOMEN > 의류 카테고리 > 맨투맨","J8":"WOMEN > 의류 카테고리 > 후드티","J9":"WOMEN > 의류 카테고리 > 니트/스웨터","J10":"WOMEN > 의류 카테고리 > 남방/셔츠","J11":"WOMEN > 의류 카테고리 > 자켓","J12":"WOMEN > 의류 카테고리 > 바지","J13":"WOMEN > 의류 카테고리 > 스커트","J14":"WOMEN > 의류 카테고리 > 케이프","J15":"WOMEN > 의류 카테고리 > 언더웨어","J16":"WOMEN > 의류 카테고리 > 원피스","J17":"WOMEN > 의류 카테고리 > 기타","J18":"WOMEN > 슈즈","J19":"WOMEN > 슈즈 > 구두","J20":"WOMEN > 슈즈 > 스니커즈","J21":"WOMEN > 슈즈 > 로퍼","J22":"WOMEN > 슈즈 > 부츠","J23":"WOMEN > 슈즈 > 샌들/슬리퍼","J24":"WOMEN > 슈즈 > 플랫슈즈","J25":"WOMEN > 슈즈 > 기타","J26":"WOMEN > 가방","J27":"WOMEN > 가방 > 숄더","J28":"WOMEN > 가방 > 크로스백","J29":"WOMEN > 가방 > 토트","J30":"WOMEN > 가방 > 백팩","J31":"WOMEN > 가방 > 클러치/파우치","J32":"WOMEN > 가방 > 버킷백","J33":"WOMEN > 가방 > 벨트백/슬링백","J34":"WOMEN > 가방 > 기타","J35":"WOMEN > 지갑/벨트","J36":"WOMEN > 지갑/벨트 > 여성용지갑","J37":"WOMEN > 지갑/벨트 > 여성용장지갑","J38":"WOMEN > 지갑/벨트 > 여성용중지갑","J39":"WOMEN > 지갑/벨트 > 여성용벨트","J40":"WOMEN > 패션잡화","J41":"WOMEN > 패션잡화 > 모자","J42":"WOMEN > 패션잡화 > 머플러/스카프","J43":"WOMEN > 패션잡화 > 주얼리","J44":"WOMEN > 패션잡화 > 키링/키홀더","J45":"WOMEN > 패션잡화 > 헤어 액세서리","J46":"WOMEN > 패션잡화 > 기타","K4":"MEN","K5":"MEN > 의류 카테고리","K6":"MEN > 의류 카테고리 > 티셔츠","K7":"MEN > 의류 카테고리 > 맨투맨","K8":"MEN > 의류 카테고리 > 후드티","K9":"MEN > 의류 카테고리 > 니트/스웨터","K10":"MEN > 의류 카테고리 > 남방/셔츠","K11":"MEN > 의류 카테고리 > 자켓","K12":"MEN > 의류 카테고리 > 바지","K13":"MEN > 의류 카테고리 > 케이프","K14":"MEN > 의류 카테고리 > 언더웨어","K15":"MEN > 의류 카테고리 > 기타","K16":"MEN > 슈즈","K17":"MEN > 슈즈 > 구두","K18":"MEN > 슈즈 > 스니커즈","K19":"MEN > 슈즈 > 로퍼","K20":"MEN > 슈즈 > 부츠","K21":"MEN > 슈즈 > 샌들/슬리퍼","K22":"MEN > 슈즈 > 기타","K23":"MEN > 가방","K24":"MEN > 가방 > 숄더","K25":"MEN > 가방 > 크로스백","K26":"MEN > 가방 > 토트","K27":"MEN > 가방 > 백팩","K28":"MEN > 가방 > 클러치/파우치","K29":"MEN > 가방 > 벨트백/슬링백","K30":"MEN > 가방 > 기타","K31":"MEN > 지갑/벨트","K32":"MEN > 지갑/벨트 > 남성용지갑","K33":"MEN > 지갑/벨트 > 명함지갑","K34":"MEN > 지갑/벨트 > 키지갑","K35":"MEN > 지갑/벨트 > 남성용벨트","K36":"MEN > 패션잡화","K37":"MEN > 패션잡화 > 모자","K38":"MEN > 패션잡화 > 머플러/스카프","K39":"MEN > 패션잡화 > 키링/키홀더","K40":"MEN > 패션잡화 > 넥타이","K41":"MEN > 패션잡화 > 주얼리","K42":"MEN > 패션잡화 > 기타","K43":"NEW IN","K44":"SALE","K45":"SCRATCH","L4":"KIDS","L5":"KIDS > 여성용 KIDS","L6":"KIDS > 여성용 KIDS > 아우터","L7":"KIDS > 여성용 KIDS > 반팔티셔츠","L8":"KIDS > 여성용 KIDS > 긴팔티셔츠","L9":"KIDS > 여성용 KIDS > 맨투맨","L10":"KIDS > 여성용 KIDS > 후드티","L11":"KIDS > 여성용 KIDS > 남방/셔츠","L12":"KIDS > 여성용 KIDS > 니트/스웨터","L13":"KIDS > 여성용 KIDS > 바지","L14":"KIDS > 여성용 KIDS > 치마","L15":"KIDS > 여성용 KIDS > 원피스","L16":"KIDS > 여성용 KIDS > 슈즈","L17":"KIDS > 의류 카테고리","L18":"KIDS > 의류 카테고리 > 아우터","L19":"KIDS > 의류 카테고리 > 반팔티셔츠","L20":"KIDS > 의류 카테고리 > 긴팔티셔츠","L21":"KIDS > 의류 카테고리 > 맨투맨","L22":"KIDS > 의류 카테고리 > 후드티","L23":"KIDS > 의류 카테고리 > 남방/셔츠","L24":"KIDS > 의류 카테고리 > 니트/스웨터","L25":"KIDS > 의류 카테고리 > 바지","L26":"KIDS > 의류 카테고리 > 치마","L27":"KIDS > 의류 카테고리 > 원피스","L28":"KIDS > 의류 카테고리 > 언더웨어","L29":"KIDS > 슈즈","L30":"KIDS > 패션잡화","L31":"KIDS > 패션잡화 > 모자","L32":"KIDS > 패션잡화 > 가방","L33":"KIDS > 패션잡화 > 수영복·케이프","L34":"KIDS > 패션잡화 > 머플러/스카프","L35":"KIDS > 패션잡화 > 헤어 액세서리","L36":"KIDS > 패션잡화 > 양말","L37":"KIDS > 패션잡화 > 담요/타월","L38":"KIDS > 패션잡화 > 기타","L39":"GOLF","L40":"GOLF > WOMEN","L41":"GOLF > WOMEN > 의류","L42":"GOLF > WOMEN > 슈즈","L43":"GOLF > WOMEN > 가방","L44":"GOLF > WOMEN > 지갑/벨트","L45":"GOLF > WOMEN > 패션잡화","L46":"GOLF > MEN","L47":"GOLF > MEN > 의류","L48":"GOLF > MEN > 슈즈","L49":"GOLF > MEN > 가방","L50":"GOLF > MEN > 지갑/벨트","L51":"GOLF > MEN > 패션잡화","L52":"LIFE","L53":"LIFE > TABLETOP","J55":"옵션카테고리","K55":"옵션카테고리","J56":"L,M,S,XL,XXL,XXXL","K56":"36,38,40,42,44,46","J57":"4A,6A,8A,10A","K57":"35,35.5,36,36.5,37,37.5,38,38.5,39,39.5,40","J58":"L,M,S,XL,XS,XXL","K58":"L,M,S,XS","J59":"12A,14A","K59":"3A,4A,5A,6A,7A,8A,10A","J60":"34,36,38,40,42,44","K60":"3A,4A,6A,8A,10A","J61":"1,2,3,4,5,6","K61":"68-74,80-86,92-98,104-110,116-122,128-134,140-146","J62":"2-3,4-5,6-7,8-9,10-11,12-13","K62":"3A,4A","J63":"L,M,S,XL,XS,XXL,XXXL","K63":"5A,6A","J64":"44,46,48,50,52,54","K64":"3A,4A,6A,8A,10A,12A,14A","J65":"0,1,2,3,4,5","K65":"29,30,31,32,33,34,36,38,40","J66":"L,M,S,XL","K66":"1,2,3,4,5,6","J67":"4A,6A,8A,10A,12A,14A","K67":"8A","J68":"39,40,41,42,43,44","K68":"2A,3-6M,3A,6-9M,9-12M,12-18M,18-24M","J69":"35,35.5,36,36.5,37,37.5,38,38.5,39","K69":"12Y,14+,14Y","J70":"35,36,37,38,39,40,41","K70":"39,39.5,40,40.5,41,41.5,42,42.5,43","J71":"34,36,38,40,42","K71":"L,M,S,XL,XS,XXL,XXS,XXXL","J72":"L,M,S,XL,XS,XXL,XXS","K72":"39,40,41,42,43,44,45","J73":"L,M,S,XL,XS","K73":"56,57,58,59","J74":"35,36,37,38,39,40","K74":"12Y,14Y","J75":"56-62,68-74,80-86,92-98,104-110,116-122,128-134,140-146","K75":"2A,3A,4A,6A,8A,10A","J76":"2Y,3Y,4Y,5Y,6Y,8Y,10Y","K76":"5,5.5,6,6.5,7,7.5,8,8.5,9,9.5,10","J77":"L,M,S","K77":"4Y,6Y,8Y,10Y","J78":"L,M,S,XL,XS,XXS","K78":"10-12,12-14,14-16,16,18-20","J79":"L,M,S,XL,XXL","K79":"1,2,3","J80":"32,34,36,38,40,42","K80":"39,39.5,40,40.5,41,41.5,42,42.5,43,43.5,44","J81":"34,36,38,40,42,44,46","K81":"39,39.5,40,40.5,41,41.5,42,42.5,43,44","J82":"35,36,37,38,39,40,41,42,43,44,45,46","K82":"2,4,6,8,10,12","J83":"5,5.5,6,6.5,7,7.5,8,8.5,9","K83":"M,S","J84":"5,6,7,8,9,10","K84":"3A,4A,5A,6A,7A,8A,10A,12A","J85":"3A,4A,5A,6A,8A","K85":"3A,4A,5A,6A,8A,10A","J86":"27,28,29,30,31,32,33","K86":"5C,5D,5.5C,5.5D,6C,6D,6.5C,6.5D,7C,7D,7.5C,7.5D,8C,8D,8.5C,8.5D,9C,9D","J87":"2Y,3Y,4Y,5Y,6Y,8Y,10Y","K87":"4M,6M,8M,10M,12M,14M","J88":"12Y,14Y,16Y","K88":"80,85,90,95,100,105,110,115","J89":"12-14A,16A,18-20A","J90":"4A,5A,6A,6(X)A,7A,8-10A"};
var C_TITLE='FFFFC000', C_LABEL='FFFFFF00', C_INPUT='FFEAF4FF', C_NOTE='FF7F7F7F', C_REQ='FFFDE9E7';
var DETAIL_ROWS=[
  ['브랜드한글','예) 아페쎄 — 상품명에서 자동으로 채워져요. 비워도 됩니다'],
  ['품목(카테고리 단어)','예) 카드지갑, 티셔츠 — 상품명에서 자동 인식. 비워도 됩니다'],
  ['수입여부','비우면 "병행 수입"'],
  ['제조년월','예) 2026 F/W — 상품명 시즌에서 자동. 비워도 됩니다'],
  ['색상','예) 블랙 — 상품명에서 자동. 비워도 됩니다'],
  ['구성품','비우면 "정품택 + 더스트백 + 정품제품 + 자체보증서"'],
  ['수납공간','지갑·가방류만 적으세요 — 예) 카드 6칸 / 지폐 1칸 / 동전 1칸']
];
var KEY_OF={'품목(카테고리 단어)':'카테고리'};
var EXTRA_N=5, SIZE_ROWS=10, SIZE_COLS=6, COLS='DEFGHI';


/* 옵션값 작은 순 정렬: XXS<XS<S<M<L<XL<XXL / 숫자(35<35.5<36) / 나이(3-6M<2A<3A<14Y) / 범위(68-74<80-86). 못 읽는 값(단품·FREE 등)은 맨 뒤 */
var LETTER={XXXS:-3,'3XS':-3,XXS:-2,'2XS':-2,XS:-1,S:0,M:1,L:2,XL:3,XXL:4,'2XL':4,XXXL:5,'3XL':5,'4XL':6,XXXXL:6};
function sizeKey(raw){
  var s=String(raw==null?'':raw).trim().toUpperCase().replace(/\s+/g,''), m;
  if(LETTER.hasOwnProperty(s)) return [2,LETTER[s],0];
  if((m=s.match(/^(\d)XL$/))) return [2,+m[1]+1,0];
  if((m=s.match(/^(\d{1,2})(?:-(\d{1,2}))?\(?X?\)?([MAY])$/))){
    var u=m[3]==='M'?1:12; return [1,(+m[1])*u,(+(m[2]||0))*u];
  }
  if((m=s.match(/^(\d{1,2})\+$/))) return [1,(+m[1])*12,0.5];
  if((m=s.match(/^(\d+(?:\.\d+)?)(?:-(\d+(?:\.\d+)?))?([A-Z]?)$/))) return [0,+m[1],(m[2]?+m[2]:0)+(m[3]?m[3].charCodeAt(0)/1000:0)];
  return [3,0,0];
}
function sortSizes(arr){
  return arr.map(function(v,i){ return {v:v,i:i,k:sizeKey(v)}; }).sort(function(a,b){
    for(var j=0;j<3;j++){ if(a.k[j]!==b.k[j]) return a.k[j]<b.k[j]?-1:1; }
    return a.i-b.i;
  }).map(function(o){ return o.v; });
}

function build(ExcelJS,v){
  v=v||{}; var wb=new ExcelJS.Workbook(), ws=wb.addWorksheet('Sheet1',{views:[{state:'frozen',ySplit:4,showGridLines:false}]});
  var thin={style:'thin',color:{argb:'FFBFBFBF'}}, border={top:thin,left:thin,bottom:thin,right:thin};
  [['A',2],['B',2],['C',34],['D',30],['E',20],['F',24],['G',16],['H',16],['I',16],['J',55],['K',35],['L',35]].forEach(function(c){ ws.getColumn(c[0]).width=c[1]; });
  function cell(a,val,kind){
    var c=ws.getCell(a); if(val!==undefined&&val!==null&&val!=='') c.value=val;
    c.font={name:'맑은 고딕',size:10,bold:kind==='title'||kind==='label'};
    c.alignment={vertical:'middle',wrapText:kind==='note'?false:true};
    if(kind==='title'){ c.fill={type:'pattern',pattern:'solid',fgColor:{argb:C_TITLE}}; c.border=border; }
    else if(kind==='label'){ c.fill={type:'pattern',pattern:'solid',fgColor:{argb:C_LABEL}}; c.border=border; }
    else if(kind==='input'){ c.fill={type:'pattern',pattern:'solid',fgColor:{argb:C_INPUT}}; c.border=border; }
    else if(kind==='req'){ c.fill={type:'pattern',pattern:'solid',fgColor:{argb:C_REQ}}; c.border=border; }
    else if(kind==='note'){ c.font={name:'맑은 고딕',size:9,italic:true,color:{argb:C_NOTE}}; }
    return c;
  }
  function str(x){ return x==null?'':String(x); }
  var tiers=v.tiers||[], cats=v.cats||[];

  /* 제목·범례 */
  cell('C2',v.tplName?('상품정보 기본양식 · '+v.tplName):'상품정보 기본양식','title'); ws.getCell('C2').font={name:'맑은 고딕',size:14,bold:true};
  cell('D2','사진 자동화 ②에 올리면 ③ 상세 정보와 ④ 사이트 등록에 같이 쓰입니다','note');
  cell('C3','범례','label'); cell('D3','입력칸 (여기에 적기)','input'); cell('E3','구역 제목','title'); cell('F3','항목 이름','label'); cell('G3','필수 입력','req');
  cell('H3','회색 글씨 = 설명','note');

  /* ===== 1. 자동등록 (서버가 읽는 칸 — 위치를 옮기지 마세요) ===== */
  cell('C4','자동등록양식','title'); cell('D4','▼ 사이트 자동등록과 사진 자동화 모두 사용 (칸 위치 고정)','note');
  var basic=[[6,'브랜드',v.brand,'req','필수 · 사이트에 등록된 브랜드와 같아야 해요. 예) A.P.C.'],
    [7,'소재',v.material,'input','예) 겉감 소가죽 / 울 100%'],
    [8,'원산지',v.origin,'req','필수 · 예) 이탈리아, 스페인'],
    [9,'키즈상품여부 (등록해야될때만 Y표기)',v.kids?'Y':'','input','키즈 사이트에도 같이 등록할 때만 Y'],
    [10,'키즈상품여부가 Y일때 가격',v.kids?String(v.kidsPrice||'').replace(/[^0-9]/g,''):'','input','D9가 Y일 때만 · 숫자만 (예 150000)'],
    [11,'키즈상품여부가 Y 일때 노출여부(Y노출)',v.kids?(v.kidsShow?'Y':'N'):'','input','D9가 Y일 때만 · Y면 등록하는 즉시 노출']];
  basic.forEach(function(b){ cell('C'+b[0],b[1],'label'); cell('D'+b[0],b[2],b[3]); cell('E'+b[0],b[4],'note'); });
  ws.getCell('D9').dataValidation={type:'list',allowBlank:true,formulae:['"Y,N"']};
  ws.getCell('D11').dataValidation={type:'list',allowBlank:true,formulae:['"Y,N"']};

  /* 옵션 표: 칸 위치(D17~F18)는 서버가 읽으므로 그대로 두고, 이름표만 알아보기 쉽게 */
  cell('C16','옵션 (사이즈 등)','title'); cell('D16','① 옵션 이름','label'); cell('E16','② 옵션 값 (쉼표로 구분 · 작은 사이즈부터)','label'); cell('F16','③ 실제 입고된 값 (쉼표)','label');
  cell('G16','옵션 값은 불러올 때 작은 순(XS·S·M·L·XL / 35·35.5·36 / 3A·4A)으로 자동 정렬돼요','note');
  cell('C17','옵션 1줄 (필수)','label'); cell('C18','옵션 2줄 (색상 등, 필요할 때만)','label');
  [17,18].forEach(function(r,i){ var t=tiers[i]||{};
    cell('D'+r,t.name,'input'); cell('E'+r,sortSizes(t.values||[]).join(','),'input'); cell('F'+r,sortSizes(t.real||[]).join(','),'input'); });
  cell('G17','예) 사이즈 | S,M,L | M,L   (단품이면 단품 | 단품 | 단품)','note');
  cell('G18','③을 비우면 그 옵션은 전부 품절로 등록돼요. ③의 값은 ②에 있는 값만 쓰세요','note');
  ws.getRow(17).height=24; ws.getRow(18).height=24;

  var cc=['D','E','F','G','H'];
  cc.forEach(function(c,i){ cell(c+'19','카테고리'+(i+1)+'차','label'); cell(c+'22','카테고리'+(i+6)+'차','label'); });
  cell('C20','카테고리','label'); cell('C23','카테고리','label');
  cc.forEach(function(c,i){ cell(c+'20',cats[i],'input'); cell(c+'23',cats[i+5],'input'); });
  cell('D21','← 오른쪽 J~L열의 메뉴 목록에서 전체 경로를 복사해 붙여넣으세요 (최소 1개, 최대 10개)','note');
  ws.getRow(20).height=30; ws.getRow(23).height=30;

  /* ===== 2. 상세페이지 정보 (사진 자동화 전용) ===== */
  var detail=v.detail||{};
  var dvals={'브랜드한글':v.brandKo,'품목(카테고리 단어)':v.categoryWord,'수입여부':v.imported,'제조년월':v.mfg,'색상':v.color,'구성품':v.parts||(v.defaults&&v.defaults['구성품'])||'','수납공간':v.storage};
  cell('C26','상세페이지 정보 (사진 자동화)','title'); cell('D26','▼ 상세페이지 Information 표에 들어갑니다. 비워둔 칸은 화면에서 직접 입력하거나 상품명에서 자동으로 채워져요','note');
  var shown=DETAIL_ROWS.filter(function(d){ return !(v.infoRows&&d[0]==='제조년월'&&v.infoRows.indexOf('제조년월')<0); });
  shown.forEach(function(d,i){ var r=27+i; cell('C'+r,d[0],'label'); cell('D'+r,dvals[d[0]],'input'); cell('E'+r,d[1],'note'); });

  /* ===== 3. 추가 항목 ===== */
  cell('C35','추가 항목 (상품 종류별)','title'); cell('D35','▼ 의류의 핏·세탁방법, 신발의 굽높이 등 — 항목 이름과 값을 적으면 화면 ③에 항목이 새로 생겨요','note');
  cell('C36','추가항목','label'); cell('D36','항목 이름','label'); cell('E36','값','label');
  var ex=v.extras||{}, exKeys=Object.keys(ex).filter(function(k){ return ex[k]; });
  (v.extraNames||[]).forEach(function(n){ if(exKeys.indexOf(n)<0) exKeys.push(n); });
  for(var i=0;i<EXTRA_N;i++){ var r=37+i; cell('C'+r,'추가항목 '+(i+1),'label'); cell('D'+r,exKeys[i],'input'); cell('E'+r,exKeys[i]?ex[exKeys[i]]:'','input'); }
  cell('F37','예) 핏 | 레귤러핏',"note"); cell('F38','예) 세탁방법 | 드라이클리닝','note');

  /* ===== 4. 실측표 (템플릿에 실측표가 있을 때만) — 읽기는 register.js parseSheet1Detail 의 '사이즈 ↓' 규칙 ===== */
  if(v.sizeTable&&v.sizeTable.length>1){
    /* 완성 엑셀: 화면에 입력한 실측표를 값까지 그대로 (6열 넘는 표는 아래 '상세' 시트에만 — 이 칸 폭이 6열까지) */
    var stb=v.sizeTable, scols=Math.max.apply(null,stb.map(function(r){return r.length;}))-1;
    if(scols>=1&&scols<=6){
      cell('C44','실측표 (cm)','title'); cell('D44','▼ 화면 ③에 입력한 실측표 — 다시 ②에 올리면 그대로 채워져요','note');
      cell('C45','사이즈 ↓','label');
      for(var hi=0;hi<scols;hi++) cell(COLS[hi]+'45',str(stb[0][hi+1]),'label');
      stb.slice(1).forEach(function(row,j){ var r=46+j; cell('C'+r,str(row[0]),'label'); for(var ci=0;ci<scols;ci++) cell(COLS[ci]+r,str(row[ci+1]),'input'); });
    }
  } else if(v.sizeCols&&v.sizeCols.length){
    cell('C44','실측표 (cm)','title'); cell('D44','▼ 사이즈별 실측값을 적으세요. 비워 둔 칸은 화면 ③에서 직접 입력해도 돼요','note');
    cell('C45','사이즈 ↓ '+(v.sizeCorner||''),'label');
    v.sizeCols.slice(0,6).forEach(function(h,i){ cell(COLS[i]+'45',h,'label'); });
    (v.sizeRows||[]).slice(0,10).forEach(function(sz,j){ var r=46+j; cell('C'+r,sz,'label'); v.sizeCols.slice(0,6).forEach(function(h,i){ cell(COLS[i]+r,'','input'); }); });
  }

  /* ===== 완성 엑셀: '상세' 시트(전체 값·실측표 그대로) — 읽기는 register.js parseInfoWorkbook 의 '상세' 시트 규칙 ===== */
  if(v.completed){
    var wd=wb.addWorksheet('상세'), rows=[['항목','값']];
    [['상품명(입력)',v.pname],['브랜드한글',v.brandKo],['카테고리',v.categoryWord],['수입여부',v.imported],['제조년월',v.mfg],['색상',v.color],['구성품',v.parts],['수납공간',v.storage]].forEach(function(r){ if(r[1]) rows.push([r[0],r[1]]); });
    Object.keys(v.extras||{}).forEach(function(k){ if(v.extras[k]) rows.push([k,v.extras[k]]); });
    rows.push([]); rows.push(['실측표']);
    (v.sizeTable||[]).forEach(function(r){ rows.push(r); });
    rows.forEach(function(r,ri){ r.forEach(function(c,ci){ if(c!==''&&c!=null){ var x=wd.getCell(ri+1,ci+1); x.value=String(c); x.font={name:'맑은 고딕',size:10,bold:ri===0||(ci===0&&ri>0&&!(v.sizeTable||[]).length)}; } }); });
    wd.getColumn(1).width=28; wd.getColumn(2).width=40;
  }

  /* ===== 참고 메뉴 목록 (J~L열) — 복사해서 붙여넣기용 ===== */
  cell('J2','◀ 참고용 메뉴 목록 (필요한 것을 복사해서 왼쪽 칸에 붙여넣기)','note');
  Object.keys(REF).forEach(function(a){
    var head=(a==='J3'||REF[a]==='옵션카테고리'||/^[JKL]4$/.test(a));
    var c=ws.getCell(a); c.value=REF[a]; c.font={name:'맑은 고딕',size:10,bold:head};
    if(head){ c.fill={type:'pattern',pattern:'solid',fgColor:{argb:C_TITLE}}; }
  });
  return wb;
}

function loadScript(src){
  return new Promise(function(res,rej){ var s=document.createElement('script'); s.src=src; s.onload=res; s.onerror=function(){ rej(new Error('엑셀 도구를 불러오지 못했어요')); }; document.head.appendChild(s); });
}
function buffer(v){
  var p=root.ExcelJS?Promise.resolve():loadScript('assets/libs/exceljs-4.4.0.min.js');
  return p.then(function(){ return build(root.ExcelJS,v).xlsx.writeBuffer(); });
}
function download(v,filename){
  return buffer(v).then(function(buf){
    var a=document.createElement('a'); a.href=URL.createObjectURL(new Blob([buf],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}));
    a.download=filename||'상품정보_기본양식.xlsx'; document.body.appendChild(a); a.click(); a.remove();
  });
}
root.PhotoSizeSort=sortSizes;
root.PhotoTemplate={build:build,buffer:buffer,download:download,REF:REF,DETAIL_ROWS:DETAIL_ROWS,KEY_OF:KEY_OF};
})(typeof window!=='undefined'?window:globalThis);
