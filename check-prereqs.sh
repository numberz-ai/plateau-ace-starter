#!/usr/bin/env bash
# Plateau ACE workshop - laptop pre-check (macOS / Linux).
# Reads only. Installs nothing, changes nothing.
# Usage:  bash check-prereqs.sh <gitlab-host>      e.g. bash check-prereqs.sh gitlab.plateau.example
GITLAB_HOST="${1:-gitlab.com}"
NAME="$(git config user.name 2>/dev/null | tr -cs 'A-Za-z0-9' '-' | sed -E 's/^-+|-+$//g')"
NAME="${NAME:-$(whoami)}"
OUT="ace-precheck-${NAME}.txt"
FAILS=0
: > "$OUT"

say()  { printf '%s\n' "$1" | tee -a "$OUT"; }
pass() { say "PASS  $1"; }
warn() { say "WARN  $1"; }
fail() { say "FAIL  $1"; FAILS=$((FAILS+1)); }
major() { printf '%s' "$1" | sed -E 's/[^0-9]*([0-9]+).*/\1/'; }

say "Plateau ACE pre-check  $(date '+%Y-%m-%d %H:%M')  $(uname -sm)"
say "-----------------------------------------------------------"

# Operating system and hardware
if [ "$(uname)" = "Darwin" ]; then
  v="$(sw_vers -productVersion)"; [ "$(major "$v")" -ge 14 ] && pass "macOS $v" || fail "macOS $v (need 14 or later)"
  mem=$(( $(sysctl -n hw.memsize) / 1073741824 ))
else
  pass "Linux $(uname -r)"; mem=$(( $(awk '/MemTotal/{print $2}' /proc/meminfo) / 1048576 ))
fi
[ "$mem" -ge 16 ] && pass "Memory ${mem} GB" || { [ "$mem" -ge 8 ] && warn "Memory ${mem} GB (works; 16 GB recommended)" || fail "Memory ${mem} GB (need 8 GB or more)"; }
free=$(df -g "$HOME" 2>/dev/null | awk 'NR==2{print $4}'); [ -z "$free" ] && free=$(( $(df -k "$HOME" | awk 'NR==2{print $4}') / 1048576 ))
[ "$free" -ge 10 ] && pass "Free disk ${free} GB" || fail "Free disk ${free} GB (need 10 GB)"

# Git
if command -v git >/dev/null; then
  v="$(git --version | awk '{print $3}')"; m="$(major "$v")"; n="$(printf '%s' "$v" | cut -d. -f2)"
  { [ "$m" -gt 2 ] || { [ "$m" -eq 2 ] && [ "$n" -ge 40 ]; }; } && pass "Git $v" || fail "Git $v (need 2.40 or later)"
  [ -n "$(git config user.name)" ] && pass "git user.name set" || fail "git user.name not set: git config --global user.name \"Your Name\""
  [ -n "$(git config user.email)" ] && pass "git user.email set" || fail "git user.email not set: git config --global user.email you@plateau..."
else fail "Git not installed"; fi

# .NET
if command -v dotnet >/dev/null; then
  if dotnet --list-sdks 2>/dev/null | grep -q '^10\.'; then pass ".NET SDK 10 ($(dotnet --list-sdks | grep '^10\.' | tail -1 | awk '{print $1}'))"
  else fail ".NET 10 SDK not found (have: $(dotnet --list-sdks | awk '{print $1}' | tr '\n' ' '))"; fi
else fail ".NET SDK not installed (need 10)"; fi

# Node
if command -v node >/dev/null; then
  v="$(node --version)"; m="$(major "$v")"
  if [ "$m" -eq 22 ] || [ "$m" -eq 24 ]; then pass "Node $v"; elif [ "$m" -gt 24 ]; then warn "Node $v (runs, with warnings; 22 or 24 LTS recommended)"; else fail "Node $v (need 22 or 24 LTS)"; fi
  command -v npm >/dev/null && pass "npm $(npm --version)" || fail "npm missing"
else fail "Node.js not installed (need 22 or 24 LTS)"; fi

# Claude Code (the exercise runs Claude in the terminal)
if command -v claude >/dev/null; then
  pass "Claude Code $(claude --version 2>/dev/null | head -1)"
  say  "INFO  Now run: claude   then type /status  and check it shows the Plateau organization."
else fail "Claude Code not installed: curl -fsSL https://claude.ai/install.sh | bash"; fi

# GitHub CLI (warning only: the pull request stages need it; without it you compare files instead)
if command -v gh >/dev/null; then
  gh auth status >/dev/null 2>&1 && pass "GitHub CLI signed in" || warn "GitHub CLI found but not signed in: run  gh auth login  (needed for the pull request stages)"
else warn "GitHub CLI 'gh' not found (pull request stages: you will compare files instead). Install: https://cli.github.com"; fi

# Editor (warning only)
command -v code >/dev/null && pass "VS Code found" || warn "VS Code command 'code' not found (fine if you use another editor)"

# Ports
for p in 5080 5090 4200; do
  if lsof -iTCP:$p -sTCP:LISTEN >/dev/null 2>&1; then fail "Port $p is in use; close what is using it"; else pass "Port $p free"; fi
done

# Network
for u in https://claude.ai https://api.anthropic.com "https://$GITLAB_HOST" https://api.nuget.org/v3/index.json https://registry.npmjs.org; do
  code=$(curl -s -o /dev/null -m 10 -w '%{http_code}' "$u")
  [ "$code" != "000" ] && pass "Reach $u ($code)" || fail "Cannot reach $u (proxy or firewall?)"
done
[ -n "${HTTPS_PROXY:-${https_proxy:-}}" ] && say "INFO  HTTPS proxy is set" || say "INFO  No HTTPS proxy set (fine off the corporate network)"

say "-----------------------------------------------------------"
if [ "$FAILS" -eq 0 ]; then say "RESULT  READY. Nothing to fix."
else say "RESULT  $FAILS item(s) to fix. Fix them, run again, then send $OUT to the facilitator."; fi
