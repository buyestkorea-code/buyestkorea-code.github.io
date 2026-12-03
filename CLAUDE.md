# BUYEST Toolkit — Claude 작업 규칙

## 세션 시작할 때
- `notes/이어받기.md`부터 읽고, "지금 하고 있는 일"과 "다음 할 일"에서 이어서 시작한다.
- 작업이 끝나면 `notes/이어받기.md`에 한 줄 기록을 남긴다. `notes/`는 옵시디언 볼트이고, 노트는 obsidian 플러그인의 obsidian-markdown 규칙(properties, [[위키링크]])으로 쓴다.

## 일하는 원칙 (Karpathy 4원칙)
1. **먼저 생각한다**: 코드를 고치기 전에 관련 파일을 읽고, 무엇을 왜 바꿀지 정한다. 애매하면 추측하지 말고 묻는다.
2. **단순하게 한다**: 요청을 해결하는 가장 작은 변경을 고른다. 쓰지 않을 추상화나 옵션은 만들지 않는다.
3. **요청한 것만 바꾼다**: 관련 없는 코드, 포맷, 주석은 건드리지 않는다. 고칠 게 보이면 말로만 알린다.
4. **검증한다**: 바꾼 뒤 실제로 동작하는지 확인하고, 확인하지 못한 부분은 솔직히 말한다.

## 이 저장소
- GitHub Pages로 배포되는 사내 도구 모음(HTML + JS)이다. 기본 브랜치에 올라간 파일은 공개된다. 비밀번호, API 키, 고객 정보는 커밋하지 않는다.
- 사용자는 비개발자인 대표님이다. 설명은 쉬운 한국어로 한다.

## 설치된 도구 (.claude/settings.json)
- obsidian: 옵시디언 노트, Bases, Canvas 작성
- instagram-agent: /ig-reel, /ig-caption, /ig-plan, /ig-audit 등 13개. 글만 쓰고 직접 게시하지 않음
- claude-seo: /seo audit <url>
- kordoc: 한글(HWP/HWPX) 문서 읽기와 양식 채우기
- hookify, commit-commands, claude-code-setup (공식 플러그인)
- 프로젝트 스킬: reel-to-obsidian(영상 분석 → 노트), find-skills(스킬 검색)
- 문서 변환: `markitdown 파일.xlsx -o 파일.md` (`pip install 'markitdown[all]'` 필요)
