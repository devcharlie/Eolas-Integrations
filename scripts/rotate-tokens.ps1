<#
.SYNOPSIS
Set every Cloudflare Worker secret for Eolas Integrations and mirror them into .dev.vars.

.DESCRIPTION
Handles all five Worker secrets in a single request.

Two of them are random values this script generates as 64-character hex:

  BOOKING_ADMIN_TOKEN   guards the admin API and /manage
  ICS_FEED_TOKEN        guards the read-only calendar feed

The other three cannot be generated, because they are not passwords. They identify a real
account and real mailboxes, so the script asks for them (or takes them as parameters):

  RESEND_API_KEY              issued by Resend; starts re_
  BOOKING_NOTIFICATION_EMAIL  inbox that receives consultation requests
  BOOKING_FROM_EMAIL          verified Resend sender, e.g. Eolas <bookings@domain>

Existing values in .dev.vars are offered as defaults, so pressing Enter keeps them.

The Resend key is checked against the Resend API before anything is written, because an
invalid key otherwise fails silently at the point a real client books a consultation.

SITE_URL and BUSINESS_TIME_ZONE are not secrets and live in wrangler.toml. They are not
touched here.

Hex is used for the generated tokens deliberately. The ICS token appears inside a URL path,
so characters outside A-Za-z0-9._~- break the feed URL, and shell metacharacters break
anything that sources .dev.vars.

.PARAMETER TokensOnly
Rotate the two generated tokens and leave the other three secrets alone.

.PARAMETER KeepTokens
Keep the existing tokens from .dev.vars instead of generating new ones. Useful when only the
Resend details need fixing and an existing calendar subscription should keep working.

.PARAMETER ResendApiKey
Supply the Resend key non-interactively instead of being prompted.

.PARAMETER NotificationEmail
Supply the notification inbox non-interactively.

.PARAMETER FromEmail
Supply the sender address non-interactively.

.PARAMETER SkipResendCheck
Write the Resend key without validating it first.

.EXAMPLE
pwsh -File scripts/rotate-tokens.ps1
Generate both tokens and be prompted for the Resend details.

.EXAMPLE
pwsh -File scripts/rotate-tokens.ps1 -KeepTokens
Fix only the Resend details, leaving an existing calendar subscription working.

.EXAMPLE
pwsh -File scripts/rotate-tokens.ps1 -TokensOnly
Rotate just the two generated tokens.
#>

[CmdletBinding()]
param(
    [switch]$TokensOnly,
    [switch]$KeepTokens,
    [string]$ResendApiKey,
    [string]$NotificationEmail,
    [string]$FromEmail,
    [switch]$SkipResendCheck
)

$ErrorActionPreference = 'Stop'
Set-StrictMode -Version Latest

Set-Location (Join-Path $PSScriptRoot '..')

if (-not (Test-Path 'wrangler.toml')) {
    throw "wrangler.toml not found. Run this from the Eolas-Integrations project."
}

$GeneratedKeys = @('BOOKING_ADMIN_TOKEN', 'ICS_FEED_TOKEN')
$SuppliedKeys = @('RESEND_API_KEY', 'BOOKING_NOTIFICATION_EMAIL', 'BOOKING_FROM_EMAIL')

function Write-TextNoBom {
    # Set-Content -Encoding UTF8 writes a BOM on Windows PowerShell 5.1, and utf8NoBOM only
    # exists on PowerShell 7+. A BOM here is not cosmetic: it attaches to the first key name,
    # so that key stops matching and its value silently resolves to nothing.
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

function Read-DevVars {
    $map = [ordered]@{}
    if (-not (Test-Path '.dev.vars')) { return $map }
    # Strip a BOM left by an earlier run or an editor, so the first key still matches.
    $text = [System.IO.File]::ReadAllText((Resolve-Path '.dev.vars')).TrimStart([char]0xFEFF)
    foreach ($line in ($text -split "`r?`n")) {
        if ($line -match '^\s*#' -or $line -notmatch '=') { continue }
        $parts = $line -split '=', 2
        $name = $parts[0].Trim()
        if ($name) { $map[$name] = $parts[1] }
    }
    return $map
}

function Read-Value {
    param(
        [Parameter(Mandatory)][string]$Name,
        [Parameter(Mandatory)][string]$Prompt,
        [string]$Current,
        [switch]$Masked
    )
    $hasCurrent = -not [string]::IsNullOrWhiteSpace($Current)
    $suffix = if ($hasCurrent) {
        if ($Masked) { " [Enter keeps the existing value]" } else { " [$Current]" }
    } else { '' }

    while ($true) {
        if ($Masked) {
            $secure = Read-Host -Prompt "$Prompt$suffix" -AsSecureString
            $entered = [System.Net.NetworkCredential]::new('', $secure).Password
        } else {
            $entered = Read-Host -Prompt "$Prompt$suffix"
        }
        $entered = if ($null -eq $entered) { '' } else { $entered.Trim() }

        if (-not $entered -and $hasCurrent) { return $Current }
        if ($entered) { return $entered }
        Write-Warning "$Name is required."
    }
}

function Test-ResendKey {
    param([Parameter(Mandatory)][string]$Key)
    Write-Host 'Checking the Resend key against the Resend API...'

    # -SkipHttpErrorCheck is PowerShell 7+. On 5.1 a 401 raises instead, and the status has
    # to be read off the exception, or a rejected key would look like an unreachable API.
    $response = $null
    try {
        $response = Invoke-WebRequest -Uri 'https://api.resend.com/domains' `
            -Headers @{ Authorization = "Bearer $Key" } `
            -Method Get -UseBasicParsing -TimeoutSec 30
    } catch {
        # A typed catch is not an option here: HttpResponseException does not exist on 5.1,
        # and naming it makes every call fail with "Unable to find type" - including for a
        # perfectly valid key. So catch everything and read the status off the exception.
        $status = $null
        $exception = $_.Exception
        if ($exception -and $exception.PSObject.Properties['Response'] -and $exception.Response) {
            try { $status = [int]$exception.Response.StatusCode } catch { $status = $null }
        }
        if ($null -eq $status) {
            Write-Warning "Could not reach Resend to validate the key: $($exception.Message)"
            Write-Warning 'Continuing without validation.'
            return $true
        }
        Write-Host ("  Resend rejected the key (HTTP {0})." -f $status) -ForegroundColor Red
        Write-Host '  Check the key is current and belongs to the account where your sending domain is verified.'
        return $false
    }

    if ($response.StatusCode -eq 200) {
        Write-Host '  Key accepted by Resend.' -ForegroundColor Green
        try {
            $domains = ($response.Content | ConvertFrom-Json).data
            if ($domains) {
                foreach ($d in $domains) {
                    $colour = if ($d.status -eq 'verified') { 'Green' } else { 'Yellow' }
                    Write-Host ("  domain: {0} ({1})" -f $d.name, $d.status) -ForegroundColor $colour
                }
            } else {
                Write-Warning '  No sending domains on this account yet. Email will not deliver until one is verified.'
            }
        } catch { }
        return $true
    }

    Write-Host ("  Resend rejected the key (HTTP {0})." -f $response.StatusCode) -ForegroundColor Red
    Write-Host '  Check the key is current and belongs to the account where your sending domain is verified.'
    return $false
}

# --- Decide the generated tokens --------------------------------------------
$existing = Read-DevVars

Write-Host ''
if ($KeepTokens) {
    foreach ($k in $GeneratedKeys) {
        if ([string]::IsNullOrWhiteSpace($existing[$k])) {
            throw "-KeepTokens was given but $k is not in .dev.vars. Run without -KeepTokens to generate it."
        }
    }
    $adminToken = $existing['BOOKING_ADMIN_TOKEN']
    $icsToken = $existing['ICS_FEED_TOKEN']
    Write-Host 'Keeping the existing tokens.'
} else {
    Write-Host 'Generating two 64-character hex tokens...'
    $adminToken = New-HexToken
    $icsToken = New-HexToken
    if ($adminToken -eq $icsToken) {
        throw 'Generated identical tokens. Aborting rather than reusing one value for both.'
    }
}

$secrets = [ordered]@{
    BOOKING_ADMIN_TOKEN = $adminToken
    ICS_FEED_TOKEN      = $icsToken
}

# --- Collect the values that cannot be generated ----------------------------
if (-not $TokensOnly) {
    Write-Host ''
    Write-Host 'These three identify a real account and real mailboxes, so they cannot be generated:'
    Write-Host ''

    $key = if ($ResendApiKey) { $ResendApiKey.Trim() } else {
        Read-Value -Name 'RESEND_API_KEY' -Prompt 'Resend API key (starts re_)' -Current $existing['RESEND_API_KEY'] -Masked
    }
    if (-not $key.StartsWith('re_')) {
        Write-Warning "That key does not start with 're_'."
    }
    if (-not $SkipResendCheck) {
        if (-not (Test-ResendKey -Key $key)) {
            throw 'Refusing to store a key Resend rejects. Nothing has been changed. Re-run with -SkipResendCheck to store it anyway.'
        }
    }
    $secrets['RESEND_API_KEY'] = $key

    $notify = if ($NotificationEmail) { $NotificationEmail.Trim() } else {
        Read-Value -Name 'BOOKING_NOTIFICATION_EMAIL' -Prompt 'Inbox that receives booking requests' -Current $existing['BOOKING_NOTIFICATION_EMAIL']
    }
    if ($notify -notmatch '^[^@\s]+@[^@\s]+\.[^@\s]+$') {
        throw "BOOKING_NOTIFICATION_EMAIL does not look like an email address: $notify"
    }
    $secrets['BOOKING_NOTIFICATION_EMAIL'] = $notify

    $from = if ($FromEmail) { $FromEmail.Trim() } else {
        Read-Value -Name 'BOOKING_FROM_EMAIL' -Prompt 'Sender address (e.g. Eolas Integrations <bookings@eolasintegrations.com>)' -Current $existing['BOOKING_FROM_EMAIL']
    }
    if ($from -notmatch '[^@\s]+@[^@\s]+\.[^@\s]+') {
        throw "BOOKING_FROM_EMAIL does not contain an email address: $from"
    }
    $secrets['BOOKING_FROM_EMAIL'] = $from
}

# --- Update .dev.vars, preserving unrelated keys ----------------------------
$managed = @($secrets.Keys)
$kept = @()
foreach ($name in $existing.Keys) {
    if ($managed -notcontains $name) { $kept += "$name=$($existing[$name])" }
}
$lines = @($kept) + @($managed | ForEach-Object { "$_=$($secrets[$_])" })
Write-TextNoBom -Path '.dev.vars' -Text (($lines -join "`n") + "`n")
Write-Host ''
Write-Host ("Updated .dev.vars with {0} value(s) (gitignored)." -f $managed.Count)

# --- Send to Cloudflare ------------------------------------------------------
$tempFile = Join-Path ([System.IO.Path]::GetTempPath()) ("eolas-secrets-{0}.json" -f ([guid]::NewGuid()))
try {
    Write-TextNoBom -Path $tempFile -Text ($secrets | ConvertTo-Json -Compress)

    Write-Host ("Setting {0} secret(s) on the Worker..." -f $secrets.Count)
    npx wrangler secret bulk $tempFile
    if ($LASTEXITCODE -ne 0) {
        throw "wrangler secret bulk failed with exit code $LASTEXITCODE. The local .dev.vars was already updated, so re-run this script to bring both back in step."
    }
}
finally {
    if (Test-Path $tempFile) { Remove-Item $tempFile -Force }
}

# --- Report -------------------------------------------------------------------
$siteUrl = 'https://eolasintegrations.com'
$match = Select-String -Path 'wrangler.toml' -Pattern '^\s*SITE_URL\s*=\s*"([^"]+)"' | Select-Object -First 1
if ($match) { $siteUrl = $match.Matches[0].Groups[1].Value }

Write-Host ''
Write-Host 'Done.' -ForegroundColor Green
Write-Host ("Secrets set: {0}" -f ($managed -join ', '))

if (-not $KeepTokens) {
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
    Write-Host 'Do not paste it into chat, tickets or commit messages.'
}
