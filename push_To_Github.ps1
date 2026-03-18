# ==============================================================================
# push-to-github.ps1
# optimusTOSCA -- Swarmchestrate TOSCA v2.0 Blueprint Parser
#
# Author : George Georgakakos -- Swarmchestrate Project
#
# Usage  :
#   .\push-to-github.ps1
#   .\push-to-github.ps1 -Message "feat: add new feature"
#   .\push-to-github.ps1 -Message "fix: bug fix" -Branch "dev"
# ==============================================================================

param (
    [string]$Message = "",
    [string]$Branch  = "main"
)

# -- Colour helpers ------------------------------------------------------------
function Write-Header  { param($t) Write-Host "" ; Write-Host "  $t" -ForegroundColor Cyan }
function Write-Success { param($t) Write-Host "  [OK]  $t" -ForegroundColor Green }
function Write-Info    { param($t) Write-Host "  -->   $t" -ForegroundColor White }
function Write-Warn    { param($t) Write-Host "  [!]   $t" -ForegroundColor Yellow }
function Write-Fail    { param($t) Write-Host "  [ERR] $t" -ForegroundColor Red }
function Write-Divider { Write-Host "  ------------------------------------------------------" -ForegroundColor DarkGray }

function Write-Banner {
    Write-Host ""
    Write-Host "  ======================================================" -ForegroundColor DarkCyan
    Write-Host "   optimusTOSCA  -  GitHub Push Script"                   -ForegroundColor Cyan
    Write-Host "   Swarmchestrate Project  -  George Georgakakos"         -ForegroundColor DarkCyan
    Write-Host "  ======================================================" -ForegroundColor DarkCyan
    Write-Host ""
}

# -- Pre-flight checks ---------------------------------------------------------

function Assert-GitInstalled {
    if (-not (Get-Command git -ErrorAction SilentlyContinue)) {
        Write-Fail "Git is not installed or not in PATH."
        Write-Info "Download from: https://git-scm.com"
        exit 1
    }
}

function Assert-GitRepo {
    $result = git rev-parse --is-inside-work-tree 2>$null
    if ($LASTEXITCODE -ne 0) {
        Write-Fail "This folder is not a Git repository."
        Write-Info "Run: git init"
        exit 1
    }
}

function Assert-RemoteExists {
    $remote = git remote get-url origin 2>$null
    if ($LASTEXITCODE -ne 0 -or [string]::IsNullOrWhiteSpace($remote)) {
        Write-Fail "No remote 'origin' is configured."
        Write-Info "Run: git remote add origin https://github.com/georgeGeorgakakos/optimusTOSCA.git"
        exit 1
    }
    return $remote
}

# -- Show changed files --------------------------------------------------------

function Show-ChangedFiles {
    Write-Header "Changed files"
    Write-Divider

    $status = git status --short 2>$null
    if ([string]::IsNullOrWhiteSpace($status)) {
        Write-Warn "No changes detected. Nothing to push."
        Write-Host ""
        exit 0
    }

    $lines = $status -split "`n" | Where-Object { $_.Trim() -ne "" }
    foreach ($line in $lines) {
        if ($line.Length -lt 3) { continue }
        $flag = $line.Substring(0, 2).Trim()
        $file = $line.Substring(3)
        $colour = switch ($flag) {
            "M"  { "Yellow" }
            "A"  { "Green"  }
            "D"  { "Red"    }
            "??" { "Cyan"   }
            default { "White" }
        }
        Write-Host "    $flag  $file" -ForegroundColor $colour
    }

    Write-Divider
    Write-Info "$($lines.Count) file(s) staged for commit"
}

# -- Get commit message --------------------------------------------------------

function Get-CommitMessage {
    param([string]$Provided)

    if (-not [string]::IsNullOrWhiteSpace($Provided)) {
        return $Provided
    }

    Write-Host ""
    Write-Host "  Commit message prefixes:" -ForegroundColor DarkGray
    Write-Host "    feat     - new feature"     -ForegroundColor DarkGray
    Write-Host "    fix      - bug fix"          -ForegroundColor DarkGray
    Write-Host "    docs     - documentation"    -ForegroundColor DarkGray
    Write-Host "    style    - formatting"       -ForegroundColor DarkGray
    Write-Host "    refactor - code restructure" -ForegroundColor DarkGray
    Write-Host "    chore    - maintenance"      -ForegroundColor DarkGray
    Write-Host ""

    $msg = Read-Host "  Enter commit message"

    if ([string]::IsNullOrWhiteSpace($msg)) {
        Write-Fail "Commit message cannot be empty."
        exit 1
    }

    return $msg
}

# -- Run a git command and stop on failure ------------------------------------

function Invoke-Git {
    param(
        [string]   $Desc,
        [string[]] $GitArgs
    )

    Write-Info $Desc
    & git @GitArgs

    if ($LASTEXITCODE -ne 0) {
        $cmd = $GitArgs -join " "
        Write-Fail "Command failed: git $cmd"
        Write-Host ""
        exit 1
    }
}

# ==============================================================================
# MAIN
# ==============================================================================

Write-Banner

# Pre-flight
Assert-GitInstalled
Assert-GitRepo
$remoteUrl = Assert-RemoteExists

Write-Header "Repository info"
Write-Info "Remote : $remoteUrl"
Write-Info "Branch : $Branch"
Write-Info "Folder : $(Get-Location)"
Write-Divider

# Show what changed
Show-ChangedFiles

# Confirm
Write-Host ""
$confirm = Read-Host "  Proceed with push? (Y/n)"
if ($confirm -match "^[Nn]") {
    Write-Warn "Push cancelled."
    Write-Host ""
    exit 0
}

# Get commit message
$commitMessage = Get-CommitMessage -Provided $Message

Write-Header "Pushing to GitHub"
Write-Divider

# Stage all changes
Invoke-Git -Desc "Staging all changes  (git add .)" -GitArgs @("add", ".")

# Commit
Invoke-Git -Desc "Committing changes" -GitArgs @("commit", "-m", $commitMessage)

# Switch branch if needed
$currentBranch = git rev-parse --abbrev-ref HEAD 2>$null
if ($currentBranch -ne $Branch) {
    $branchExists = git branch --list $Branch
    if ([string]::IsNullOrWhiteSpace($branchExists)) {
        Invoke-Git -Desc "Creating branch $Branch" -GitArgs @("checkout", "-b", $Branch)
    }
    else {
        Invoke-Git -Desc "Switching to branch $Branch" -GitArgs @("checkout", $Branch)
    }
}

# Push
Invoke-Git -Desc "Pushing to origin/$Branch" -GitArgs @("push", "-u", "origin", $Branch)

# Done
Write-Divider
Write-Host ""
Write-Success "Push complete!"
Write-Info "View your repo at:"
Write-Host "    https://github.com/georgeGeorgakakos/optimusTOSCA" -ForegroundColor Cyan
Write-Host ""

# Show last 3 commits
Write-Header "Latest commits"
Write-Divider
git log --oneline -3
Write-Host ""