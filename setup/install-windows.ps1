# BUYEST AI 도구 한 번에 설치 (Windows, 집 PC·회사 PC 공용)
# 실행: 저장소 폴더에서 PowerShell을 열고 →  powershell -ExecutionPolicy Bypass -File setup\install-windows.ps1
# 여러 번 실행해도 안전하다 (이미 설치된 것은 건너뜀).

$ErrorActionPreference = "Continue"
function Step($t) { Write-Host "`n=== $t ===" -ForegroundColor Cyan }
function Has($cmd) { [bool](Get-Command $cmd -ErrorAction SilentlyContinue) }

Step "1. 최신 내용 받기 (git pull)"
if (Has git) { git pull } else { Write-Host "git이 없습니다: winget install Git.Git" -ForegroundColor Yellow }

Step "2. 옵시디언 앱 설치"
if (Has winget) { winget install --id Obsidian.Obsidian -e --accept-source-agreements --accept-package-agreements }
else { Write-Host "winget이 없으면 https://obsidian.md 에서 직접 받으세요." -ForegroundColor Yellow }

Step "3. markitdown (엑셀·PDF → 텍스트 변환)"
if (Has python) { python -m pip install --upgrade "markitdown[all]" }
else { Write-Host "Python이 없습니다: winget install Python.Python.3.12  (설치 후 이 스크립트를 다시 실행)" -ForegroundColor Yellow }

Step "4. Claude Code 플러그인"
if (Has claude) {
  # 저장소의 .claude/settings.json에 등록된 플러그인을 이 PC에도 설치한다
  $mk = "obsidianmd/obsidian-skills","Jakeschincariol/instagram-agent-skill","AgriciDaniel/claude-seo","chrisryugj/kordoc","Moh4696/cinematic-skill","Jakeschincariol/youtube-agent-skill","artemnovitckii/claude-animation-skills","lemomo-ai/lemo-opuscar","anthropics/claude-plugins-official"
  foreach ($m in $mk) { claude plugin marketplace add $m --scope project }
  $pl = "obsidian@obsidian-skills","instagram-agent@instagram-agent-skill","claude-seo@agricidaniel-claude-seo","kordoc@kordoc","hookify@claude-plugins-official","commit-commands@claude-plugins-official","claude-code-setup@claude-plugins-official","cinematic-skill@cinematic-skill","youtube-agent@youtube-agent-skill","animation-skills@claude-animation-skills","lemo-opuscar@lemolab"
  foreach ($p in $pl) { claude plugin install $p --scope project }
} else { Write-Host "Claude Code가 없습니다: irm https://claude.ai/install.ps1 | iex" -ForegroundColor Yellow }

Step "5. Codex (ChatGPT) 스킬"
Write-Host "Codex는 저장소의 AGENTS.md와 .agents/skills 를 자동으로 읽습니다. 따로 설치할 것 없음."
if (-not (Has codex)) { Write-Host "Codex CLI가 필요하면: npm install -g @openai/codex" -ForegroundColor Yellow }

Step "끝"
Write-Host "옵시디언을 열고 '폴더를 볼트로 열기' → OneDrive\ai-sync\company-knowledge\옵시디언노트 폴더를 고르세요." -ForegroundColor Green
Write-Host "ChatGPT 앱에는 플러그인 목록에서 'Obsidian'을 추가하세요 (https://obsidian.md/help/connectors)." -ForegroundColor Green
