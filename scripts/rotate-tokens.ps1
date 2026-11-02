<#
.SYNOPSIS
Rotate the Eolas Integrations admin and calendar-feed tokens.

.DESCRIPTION
Generates BOOKING_ADMIN_TOKEN and ICS_FEED_TOKEN as fresh 64-character hex values, sets them
on the Cloudflare Worker, and mirrors them into .dev.vars for local development without
disturbing any other keys already in that file.

Hex is used deliberately. The ICS token appears inside a URL path, so characters outside
A-Za-z0-9._~- break the calendar feed URL, and shell metacharacters break anything that
sources .dev.vars.

Secrets are sent via "wrangler secret bulk" reading a temporary JSON file, rather than piped
through stdin, because a pipeline in PowerShell appends a newline that would become part of
the stored secret.

.PARAMETER IncludeResendKey
Also prompt for RESEND_API_KEY and set it in the same request. The prompt is masked.

.EXAMPLE
pwsh -File scripts/rotate-tokens.ps1

.EXAMPLE
pwsh -File scripts/rotate-tokens.ps1 -IncludeResendKey
#>

[CmdletBinding()]
param(
    [switch]$IncludeResendKey
)

$ErrorActionPreference = 'Stop'
Set-StrictMode -Version Latest

# Run from the project root regardless of where the script was invoked.
Set-Location (Join-Path $PSScriptRoot '..')

if (-not (Test-Path 'wrangler.toml')) {
    throw "wrangler.toml not found. Run this from the Eolas-Integrations project."
}

function Write-TextNoBom {
    # Set-Content -Encoding UTF8 writes a BOM on Windows PowerShell 5.1, and utf8NoBOM only
    # exists on PowerShell 7+. A BOM here is not cosmetic: it is glued to the first key name,
    # so BOOKING_ADMIN_TOKEN stops matching and the token silently fails to resolve.
    param(
        [Parameter(Mandatory)][string]$Path,
        [Parameter(Mandatory)][AllowEmptyString()][string]$Text
    )
    $full = if ([System.IO.Path]::IsPathRooted($Path)) {
        $Path
    } else {
        [System.IO.Path]::GetFullPath((Join-Path (Get-Location).Path $Path))
    }
    [System.IO.File]::WriteAllText($full, $Text, (New-Object System.Text.UTF8Encoding($false)))
}

function New-HexToken {
    param([int]$Bytes = 32)
    $buffer = [byte[]]::new($Bytes)
    $rng = [System.Security.Cryptography.RandomNumberGenerator]::Create()
    try { $rng.GetBytes($buffer) } finally { $rng.Dispose() }
    return (($buffer | ForEach-Object { $_.ToString('x2') }) -join '')
}

Write-Host 'Generating two 64-character hex tokens...'
$adminToken = New-HexToken
$icsToken = New-HexToken

if ($adminToken -eq $icsToken) {
    throw 'Generated identical tokens. Aborting rather than reusing one value for both.'
}

$secrets = [ordered]@{
    BOOKING_ADMIN_TOKEN = $adminToken
    ICS_FEED_TOKEN      = $icsToken
}

if ($IncludeResendKey) {
    $secure = Read-Host -Prompt 'Paste the Resend API key (starts re_)' -AsSecureString
    $plain = [System.Net.NetworkCredential]::new('', $secure).Password
    if ([string]::IsNullOrWhiteSpace($plain)) {
        throw 'No Resend key entered.'
    }
    $plain = $plain.Trim()
    if (-not $plain.StartsWith('re_')) {
        Write-Warning "That key does not start with 're_'. Setting it anyway, but check it is a Resend key."
    }
    $secrets['RESEND_API_KEY'] = $plain
}

# --- Update .dev.vars, preserving unrelated keys -----------------------------
$managed = @($secrets.Keys)
$kept = @()
if (Test-Path '.dev.vars') {
    $kept = Get-Content '.dev.vars' | Where-Object {
        $line = $_
        $name = ($line -split '=', 2)[0].Trim()
        -not ($managed -contains $name)
    }
}

$lines = @($kept) + @($managed | ForEach-Object { "$_=$($secrets[$_])" })
Write-TextNoBom -Path '.dev.vars' -Text (($lines -join "`n") + "`n")
Write-Host 'Updated .dev.vars (gitignored).'

# --- Send to Cloudflare -----------------------------------------------------
$tempFile = Join-Path ([System.IO.Path]::GetTempPath()) ("eolas-secrets-{0}.json" -f ([guid]::NewGuid()))
try {
    Write-TextNoBom -Path $tempFile -Text ($secrets | ConvertTo-Json -Compress)

    Write-Host ("Setting {0} secret(s) on the Worker..." -f $secrets.Count)
    npx wrangler secret bulk $tempFile
    if ($LASTEXITCODE -ne 0) {
        throw "wrangler secret bulk failed with exit code $LASTEXITCODE. The local .dev.vars was already updated, so re-run this script to get both in step again."
    }
}
finally {
    if (Test-Path $tempFile) {
        Remove-Item $tempFile -Force
    }
}

# --- Report ------------------------------------------------------------------
$siteUrl = 'https://eolasintegrations.com'
$match = Select-String -Path 'wrangler.toml' -Pattern '^\s*SITE_URL\s*=\s*"([^"]+)"' | Select-Object -First 1
if ($match) { $siteUrl = $match.Matches[0].Groups[1].Value }

Write-Host ''
Write-Host 'Done. Both tokens rotated.' -ForegroundColor Green
Write-Host ''
Write-Host 'The old tokens no longer work. Any existing Google Calendar subscription must be'
Write-Host 'replaced with this URL:'
Write-Host ''
Write-Host ("  {0}/api/calendar/{1}" -f $siteUrl, $icsToken)
Write-Host ''
Write-Host 'In Google Calendar: Other calendars -> From URL -> paste -> Add calendar.'
Write-Host ''
Write-Host 'Treat that URL as a password. Anyone holding it can read every approved'
Write-Host 'consultation, including client names, email addresses and meeting notes.'
