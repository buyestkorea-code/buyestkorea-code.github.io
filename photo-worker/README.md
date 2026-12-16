# 사진 자동 찾기 Worker (Cloudflare) — v2
- 주소: https://buyest-photo-finder.buyest.workers.dev  (화면: ../photo-finder.html)
- 배포: `cd photo-worker` → `npx wrangler login` → `npx wrangler deploy`
- 비밀값(구글 검색 키)은 Cloudflare에만 저장한다. 코드·저장소·채팅에 적지 말 것: `npx wrangler secret put SERPER_KEY`
- 엔드포인트: `GET /find?code=품번[&color=컬러][&stage=1|2]`, `GET /img?u=사진URL`, `GET /health`
- 접근 제한: 툴킷 사이트(buyestkorea-code.github.io)와 로컬 테스트(localhost)에서 온 요청만 허용한다. 다른 곳은 403.
- 동작: 1차 파트너 사이트(Cettire·Vitkac·TheDoubleF·Biffi·Fashion Square) 직접 조회 → 못 찾거나 사진이 작으면 2차 구글 검색(한국 사이트·BUYMA·브랜드 공식몰 제외). 품번이 정확히 같은 상품만 인정한다.
- 무료 플랜 한도: 요청 1건당 외부 호출 50회(코드는 44회로 제한)·CPU 10ms. 큰 HTML은 정규식으로만 훑는다.
## 접속 코드 (선택)

- `npx wrangler secret put ACCESS_KEY` 로 설정하면 `/find`는 화면의 "접속 코드"가 맞아야 동작한다. 설정하지 않으면 누구나(Origin 표시를 흉내 내면) 검색 크레딧을 쓸 수 있다.
- 코드는 긴 영문·숫자로(한글 불가). 저장소·채팅·메모리에 적지 않는다.
- 순서: 화면 배포 → Worker 배포 → 접속 코드 설정 → 열린 탭 새로고침 → 직원 입력.
