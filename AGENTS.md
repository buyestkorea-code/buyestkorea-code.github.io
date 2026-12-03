# BUYEST Toolkit — AI 작업 규칙 (Codex·ChatGPT 등 공용)

Claude Code는 `CLAUDE.md`를 읽고, Codex와 그 밖의 에이전트는 이 파일을 읽는다. 두 파일의 규칙은 같다.

## 세션 시작할 때
- `notes/이어받기.md`부터 읽고, "지금 하고 있는 일"과 "다음 할 일"에서 이어서 시작한다. Claude가 한 작업도 여기 기록돼 있다.
- 작업이 끝나면 `notes/이어받기.md`에 한 줄 기록을 남긴다. 누가 했는지(Codex/Claude)도 적는다. `notes/`는 옵시디언 볼트이고, 노트는 obsidian-markdown 규칙(properties, [[위키링크]])으로 쓴다.

## 일하는 원칙
1. 먼저 생각한다: 관련 파일을 읽고, 무엇을 왜 바꿀지 정한다. 애매하면 묻는다.
2. 단순하게 한다: 요청을 해결하는 가장 작은 변경을 고른다.
3. 요청한 것만 바꾼다: 관련 없는 코드, 포맷, 주석은 건드리지 않는다.
4. 검증한다: 동작을 확인하고, 확인하지 못한 부분은 솔직히 말한다.

## 이 저장소
- GitHub Pages로 배포되는 사내 도구 모음(HTML + JS)이다. 기본 브랜치에 올라간 파일은 공개된다. 비밀번호, API 키, 고객 정보는 커밋하지 않는다.
- 사용자는 비개발자인 대표님이다. 설명은 쉬운 한국어로 한다.

## 공용 스킬 (.agents/skills)
- obsidian-markdown, obsidian-bases, json-canvas, obsidian-cli, obsidian-headless, defuddle, knap
- ig-* 13개 (인스타 대본, 캡션, 계획, 댓글 답장. 직접 게시하지 않음)
- kordoc 계열 (한글 HWP 문서 읽기와 양식 채우기)
- reel-to-obsidian (영상 분석 → `notes/영상분석/` 노트)
- find-skills (스킬 검색)
