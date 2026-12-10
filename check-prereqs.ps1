# Plateau ACE workshop - laptop pre-check (Windows PowerShell 5.1 or 7).
# Reads only. Installs nothing, changes nothing.
# Usage:  powershell -ExecutionPolicy Bypass -File .\check-prereqs.ps1 -GitLabHost gitlab.plateau.example
param([string]$GitLabHost = "gitlab.com")

$name = (git config user.name 2>$null)
if (-not $name) { $name = $env:USERNAME }
$out = "ace-precheck-$(($name.Trim()) -replace '[^A-Za-z0-9]+','-').txt"
$script:fails = 0
Set-Content -Path $out -Value "" -Encoding UTF8

function Say($t)  { Write-Host $t; Add-Content -Path $out -Value $t -Encoding UTF8 }
function Pass($t) { Say "PASS  $t" }
function Warn($t) { Say "WARN  $t" }
function Fail($t) { Say "FAIL  $t"; $script:fails++ }
function Has($c)  { [bool](Get-Command $c -ErrorAction SilentlyContinue) }
function Major($v) { if ($v -match '(\d+)') { [int]$Matches[1] } else { 0 } }

Say "Plateau ACE pre-check  $(Get-Date -Format 'yyyy-MM-dd HH:mm')  $([Environment]::OSVersion.VersionString)"
Say "-----------------------------------------------------------"

# Operating system and hardware
$build = [Environment]::OSVersion.Version.Build
if ($build -ge 22000) { Pass "Windows 11 (build $build)" } else { Fail "Windows build $build (need Windows 11)" }
$mem = [math]::Round((Get-CimInstance Win32_ComputerSystem).TotalPhysicalMemory / 1GB)
if ($mem -ge 16) { Pass "Memory $mem GB" } elseif ($mem -ge 8) { Warn "Memory $mem GB (works; 16 GB recommended)" } else { Fail "Memory $mem GB (need 8 GB or more)" }
$drive = (Get-Item $HOME).PSDrive
$free = [math]::Round($drive.Free / 1GB)
if ($free -ge 10) { Pass "Free disk $free GB" } else { Fail "Free disk $free GB (need 10 GB)" }

# Git
if (Has git) {
  $null = (git --version) -match '(\d+)\.(\d+)\.(\d+)'
  $v = $Matches[0]; $gm = [int]$Matches[1]; $gn = [int]$Matches[2]
  if ($gm -gt 2 -or ($gm -eq 2 -and $gn -ge 40)) { Pass "Git $v" } else { Fail "Git $v (need 2.40 or later)" }
  if (git config user.name)  { Pass "git user.name set" }  else { Fail "git user.name not set: git config --global user.name `"Your Name`"" }
  if (git config user.email) { Pass "git user.email set" } else { Fail "git user.email not set: git config --global user.email you@plateau..." }
} else { Fail "Git not installed (Git for Windows)" }

# .NET
if (Has dotnet) {
  $sdk = dotnet --list-sdks | Where-Object { $_ -match '^10\.' } | Select-Object -Last 1
  if ($sdk) { Pass ".NET SDK 10 ($($sdk.Split(' ')[0]))" } else { Fail ".NET 10 SDK not found" }
} else { Fail ".NET SDK not installed (need 10)" }

# Node
if (Has node) {
  $v = node --version; $m = Major $v
  if ($m -eq 22 -or $m -eq 24) { Pass "Node $v" } elseif ($m -gt 24) { Warn "Node $v (runs, with warnings; 22 or 24 LTS recommended)" } else { Fail "Node $v (need 22 or 24 LTS)" }
  if (Has npm) { Pass "npm $(npm --version)" } else { Fail "npm missing" }
} else { Fail "Node.js not installed (need 22 or 24 LTS)" }

# Claude Code (the exercise runs Claude in the terminal)
if (Has claude) {
  Pass "Claude Code $(claude --version 2>$null | Select-Object -First 1)"
  Say  "INFO  Now run: claude   then type /status  and check it shows the Plateau organization."
} else { Fail "Claude Code not installed: see the native installer instructions from your lead" }

# GitHub CLI (warning only: the pull request stages need it; without it you compare files instead)
if (Has gh) {
  gh auth status *> $null
  if ($LASTEXITCODE -eq 0) { Pass "GitHub CLI signed in" } else { Warn "GitHub CLI found but not signed in: run  gh auth login  (needed for the pull request stages)" }
} else { Warn "GitHub CLI 'gh' not found (pull request stages: you will compare files instead). Install: https://cli.github.com" }

# Editor (warning only)
if (Has code) { Pass "VS Code found" } else { Warn "VS Code command 'code' not found (fine if you use Visual Studio)" }

# Ports
foreach ($p in 5080, 5090, 4200) {
  $busy = Get-NetTCPConnection -LocalPort $p -State Listen -ErrorAction SilentlyContinue
  if ($busy) { Fail "Port $p is in use; close what is using it" } else { Pass "Port $p free" }
}

# Network
$urls = @("https://claude.ai", "https://api.anthropic.com", "https://$GitLabHost", "https://api.nuget.org/v3/index.json", "https://registry.npmjs.org")
foreach ($u in $urls) {
  try {
    $r = Invoke-WebRequest -Uri $u -Method Head -TimeoutSec 10 -UseBasicParsing -ErrorAction Stop
    Pass "Reach $u ($($r.StatusCode))"
  } catch {
    if ($_.Exception.Response) { Pass "Reach $u ($([int]$_.Exception.Response.StatusCode))" }
    else { Fail "Cannot reach $u (proxy or firewall?)" }
  }
}
if ($env:HTTPS_PROXY) { Say "INFO  HTTPS proxy is set" } else { Say "INFO  No HTTPS proxy set (fine off the corporate network)" }

Say "-----------------------------------------------------------"
if ($script:fails -eq 0) { Say "RESULT  READY. Nothing to fix." }
else { Say "RESULT  $($script:fails) item(s) to fix. Fix them, run again, then send $out to the facilitator." }
