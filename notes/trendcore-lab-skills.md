# 트렌드코어 스킬공유자료실 정리 + BUYEST용 추천 (2026-12-03 기준)

출처: https://www.trendcore.co.kr/lab (무료 가이드 82개, 운영: 도비스 / 주식회사 트렌드코어)
- 모든 가이드는 로그인 없이 볼 수 있음. 페이지 끝마다 유료 VOD 강의와 카톡 오픈채팅으로 안내함
- 스타 수, 설치 수, 조회수 같은 숫자는 사이트 주장이며 검증하지 않았음

## 이미 이 Claude 환경에 연결돼 있는 것 (따로 설치하지 않아도 됨)
- Context7(문서 검색), Firecrawl(웹 수집), Playwright(브라우저) → 가이드 #014, #073 내용과 같음
- marketing 플러그인(content-creation, campaign-plan, seo-audit 등) → #067과 비슷함
- remotion 플러그인 → #058, #076의 영상 자동화 기반
- canva, figma, adobe, higgsfield(이미지·영상 생성), code-review, security-review

## BUYEST 업무에 맞는 추천
### A. 바로 쓰면 좋은 것 (무료, 위험 낮음)
| # | 도구 | 용도 | 설치 |
|---|---|---|---|
| 037/052/082 | Jakeschincariol/instagram-agent-skill | 릴스 대본, 캡션, 캐러셀, 주간 계획, 댓글·DM 답장 초안 13종. 글만 쓰고 직접 게시하지 않음 | `/plugin marketplace add Jakeschincariol/instagram-agent-skill` → `/plugin install instagram-agent` |
| 072 | microsoft/markitdown | 이카운트·사방넷 엑셀, PDF, PPT를 Markdown으로 변환해 토큰 절약 | `pip install 'markitdown[all]'` |
| 080 | AgriciDaniel/claude-seo | 자사몰 SEO·GEO 진단 (`/seo audit <url>`) | `/plugin marketplace add AgriciDaniel/claude-seo` → `/plugin install claude-seo@agricidaniel-claude-seo` |
| 077 | 공식 플러그인 | hookify(안전장치 훅), commit-commands, claude-code-setup | `/plugin marketplace add anthropics/claude-plugins-official` → `/plugin install hookify@claude-plugins-official` 등 |
| 046 | Karpathy 4원칙 CLAUDE.md | 먼저 생각하기, 단순하게, 요청한 것만 바꾸기, 검증하기 | 저장소 이름이 가이드 안에서 서로 다르게 나옴 → 4줄을 직접 CLAUDE.md에 쓰는 편이 안전함 |
| 068 | vercel-labs/skills (find-skills) | 필요한 스킬을 검색해 설치 | `npx skills add vercel-labs/skills --skill find-skills -g -a claude-code` |
| 083 | chrisryugj/kordoc | 한글(HWP/HWPX) 문서 읽기와 양식 채우기 (관공서·지원사업 서류용) | `npx -y kordoc setup` |

### B. 릴스 자동화(reels-worker)를 키울 때
- #058 '모션편집' 스킬 폴더: Remotion + ffmpeg + 자막 타이밍. 7단계 쇼츠 공식
- #076: yt-dlp + Whisper + FFmpeg + Remotion으로 무음 컷, 자막, 음악 자동 처리
- #070 Leonxlnx/earshot: 효과음 생성과 배치, -14 LUFS 맞춤 (무료, MIT)
- #036 calesthio/OpenMontage: 촬영 없이 제품 광고 영상 제작 (AGPL, fal.ai·Kling은 유료)
- ⚠ Remotion은 직원 3명 이하 회사만 무료. BUYEST는 4명 이상이면 상업 라이선스가 필요함

### C. 주의하거나 피할 것
- #014 Strix: `curl ... | bash` 원격 스크립트 실행 방식. 설치하지 않음. 보안 점검은 내장 /security-review로 대체
- #033 claude-mem: 텔레메트리가 기본으로 켜져 있음. 그대로 설치하면 유료 클라우드(CMEM Pro)로 연결되고, 요약할 때 사용량도 소모함
- #055 headroom: Claude와 API 사이에서 모든 트래픽을 가로채는 구조라 신중해야 함
- #052/#074 Uplika: SNS 계정에 게시·쓰기 권한을 외부 업체에 주는 것. 베타 이후 유료(월 20건 무료, 이후 월 $10부터)
- #014 ECC (스킬 286개): 너무 커서 한도를 빨리 소모하고 무엇이 도는지 파악하기 어려움
- #064 경쟁사 릴스를 브라우저로 수집하는 방식은 인스타 약관 위반 소지가 있음

## 그 밖의 유용한 팁
- #063 한도 아끼기: /clear, /compact, 짧은 답변 요청, 상황에 맞게 모델 선택
- #062 디자인 스킬: anthropics frontend-design, ui-ux-pro-max, impeccable, taste-skill
- #040 유튜브 영상·채널 분석: bradautomates/claude-video + Gemini 무료 키
