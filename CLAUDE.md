# BUYEST Toolkit — Claude 작업 규칙

## 이 저장소의 AI 파일은 "스킬·플러그인 설치용"이다
- `.claude/`, `.agents/skills/`, `setup/`은 여러 PC·여러 AI에 같은 스킬과 플러그인을 설치하려고 둔 것이다. 설치 방법은 `setup/설치가이드.md`.
- **이어받기·작업 기록은 이 저장소에 남기지 않는다.** 기존 방식 그대로 OneDrive 공용 메모리(`~/OneDrive/claude-sync/shared-memory/`)와 인계 폴더(`~/OneDrive/ai-sync/handoff/`)만 쓴다. 기록 장소를 두 군데로 나누지 않는다.
- 이 저장소는 **공개**다. 업무 노트(옵시디언)는 `~/OneDrive/ai-sync/company-knowledge/옵시디언노트/`에만 두고, `notes/` 폴더는 커밋하지 않는다(.gitignore).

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
- cinematic-skill: 조사한 내용을 대본·음성·장면으로 만들어 다큐/브랜드 영상(코드로 렌더링)을 제작. 별도로 pip 패키지와 ffmpeg 필요
- youtube-agent: /yt-script, /yt-package, /yt-retention 등 11개. 유튜브 대본·제목·분석만 하고 직접 올리지 않음
- animation-skills: /ps2, /sims, /vox, /minecraft 등 16가지 그림체의 세로 애니메이션 (macOS·Linux 기준, ffmpeg·Node·Python 필요)
- lemo-opuscar: 영화 스타일 99개로 단편 영화를 코드로 제작 (Node 20+, ffmpeg 7+, Python 3.11+ 필요)
- hookify, commit-commands, claude-code-setup (공식 플러그인)
- 프로젝트 스킬: reel-to-obsidian(영상 분석 → OneDrive 옵시디언노트), find-skills(스킬 검색)
- 문서 변환: `markitdown 파일.xlsx -o 파일.md` (`pip install 'markitdown[all]'` 필요)
