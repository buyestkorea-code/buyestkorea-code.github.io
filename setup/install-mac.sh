#!/usr/bin/env bash
# BUYEST AI 도구 한 번에 설치 (Mac). 실행: 저장소 폴더에서  bash setup/install-mac.sh
# 여러 번 실행해도 안전하다.
has() { command -v "$1" >/dev/null 2>&1; }
step() { printf '\n=== %s ===\n' "$1"; }

step "1. 최신 내용 받기"; git pull
step "2. 옵시디언 앱"
if has brew; then brew list --cask obsidian >/dev/null 2>&1 || brew install --cask obsidian
else echo "Homebrew가 없으면 https://obsidian.md 에서 직접 받으세요."; fi
step "3. markitdown"; if has python3; then python3 -m pip install --user --upgrade 'markitdown[all]'; else echo "python3가 필요합니다."; fi
step "4. Claude Code 플러그인"
if has claude; then
  for m in obsidianmd/obsidian-skills Jakeschincariol/instagram-agent-skill AgriciDaniel/claude-seo chrisryugj/kordoc Moh4696/cinematic-skill Jakeschincariol/youtube-agent-skill artemnovitckii/claude-animation-skills lemomo-ai/lemo-opuscar anthropics/claude-plugins-official; do
    claude plugin marketplace add "$m" --scope project; done
  for p in obsidian@obsidian-skills instagram-agent@instagram-agent-skill claude-seo@agricidaniel-claude-seo kordoc@kordoc \
           hookify@claude-plugins-official commit-commands@claude-plugins-official claude-code-setup@claude-plugins-official cinematic-skill@cinematic-skill \
           youtube-agent@youtube-agent-skill animation-skills@claude-animation-skills lemo-opuscar@lemolab; do
    claude plugin install "$p" --scope project; done
else echo "Claude Code 설치: curl -fsSL https://claude.ai/install.sh | bash"; fi
step "5. Codex"; echo "Codex는 AGENTS.md와 .agents/skills 를 자동으로 읽습니다."
step "끝"; echo "옵시디언 → '폴더를 볼트로 열기' → ~/OneDrive/ai-sync/company-knowledge/옵시디언노트 폴더. ChatGPT 앱에는 플러그인 'Obsidian' 추가."
