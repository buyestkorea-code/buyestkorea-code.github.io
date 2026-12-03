---
name: reel-to-obsidian
description: 인스타 릴스·유튜브 쇼츠·틱톡·웹 글 링크를 분석해서 옵시디언 노트(OneDrive 옵시디언노트/영상분석/)로 저장한다. "이 영상 분석해", "이것도 옵시디언에 넣어", 릴스/쇼츠 링크만 붙여넣었을 때 사용.
---

# 영상 분석 → 옵시디언 노트

`~/OneDrive/ai-sync/company-knowledge/옵시디언노트/` 폴더가 옵시디언 볼트다. 이 저장소(공개)의 `notes/`에는 쓰지 않는다. 노트는 Obsidian Flavored Markdown(properties, [[위키링크]], callout)으로 쓴다.
공식 obsidian 플러그인(obsidian-markdown, obsidian-bases 스킬)이 설치돼 있으면 그 문법 규칙을 따른다.

## 1. 수집
- 추적 파라미터(utm_*, fbclid, igsh, cnvx 등)는 지우고 저장한다.
- 인스타 릴스: Firecrawl `firecrawl_scrape`로 URL을 읽으면 계정, 캡션, 좋아요·댓글·재생 수가 나온다. 안 되면 hasdata `getInstagramReels`(handle)로 같은 릴스를 찾는다.
- 유튜브: 자막을 구할 수 있으면 자막을 쓴다. 영상 파일 다운로드는 사용자가 요청할 때만 한다(저작권 문제).
- 캡션에 나온 주장(신제품 발표, 숫자, 날짜)은 검색으로 1차 출처를 확인한다. 확인하지 못한 주장은 "미확인"으로 적는다.

## 2. 노트 쓰기 — `~/OneDrive/ai-sync/company-knowledge/옵시디언노트/영상분석/YYYY-MM-DD-계정-주제.md`
```markdown
---
type: 영상분석
플랫폼: instagram
채널: "@계정"
원본: https://...
게시일: YYYY-MM-DD
분석일: YYYY-MM-DD
조회: 0
좋아요: 0
댓글: 0
주제: [태그1, 태그2]
BUYEST적용: 높음 | 중간 | 낮음
---
# 제목

## 한 줄 요약
## 내용 정리
## 사실 확인
> [!check] 확인됨 / [!warning] 미확인·과장
## 훅·구성 분석  (첫 3초, 구조, CTA. 예: "댓글 달면 DM"처럼 댓글을 늘리는 장치)
## BUYEST에 쓰려면
## 관련
- [[다른 노트]]
```
- 숫자는 분석한 날 기준이라고 적는다.
- 관련된 기존 노트(볼트 안)를 찾아 위키링크로 잇는다.

## 3. 마무리
사용자에게 요약 3~5줄, 사실 확인 결과, 노트 경로를 알려 준다. 노트는 OneDrive에 저장되므로 커밋할 것이 없다. 이어받기 기록이 필요하면 공용 메모리에만 남긴다.
