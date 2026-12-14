# Backup the Render PostgreSQL database with pg_dump.
# Usage:
#   .\scripts\backup-render.ps1 -DatabaseUrl "postgresql://user:pass@host/db"
#
# Get the URL from Render -> your database -> Connect -> External Database URL.
# Keep the resulting .dump file somewhere safe (it is a full backup).

param(
  [Parameter(Mandatory = $true)][string]$DatabaseUrl,
  [string]$OutDir = (Join-Path $PSScriptRoot '..\BACKEND\backups')
)

$ErrorActionPreference = 'Stop'

$pgCmd = Get-Command pg_dump -ErrorAction SilentlyContinue
$pgDump = if ($pgCmd) { $pgCmd.Source } else { $null }
if (-not $pgDump) {
  $pgDump = Get-ChildItem 'C:\Program Files\PostgreSQL\*\bin\pg_dump.exe' -ErrorAction SilentlyContinue |
    Sort-Object FullName -Descending | Select-Object -First 1 -ExpandProperty FullName
}
if (-not $pgDump) { throw 'pg_dump.exe not found. Install PostgreSQL client tools or add them to PATH.' }

New-Item -ItemType Directory -Force -Path $OutDir | Out-Null
$file = Join-Path $OutDir ("Campus_connect_db_{0}.dump" -f (Get-Date -Format 'yyyyMMdd_HHmmss'))

& $pgDump -F c -d $DatabaseUrl -f $file
if ($LASTEXITCODE -ne 0) { throw "pg_dump failed with exit code $LASTEXITCODE" }

# Integrity check: pg_restore must be able to read the archive.
$pgRestore = Join-Path (Split-Path $pgDump) 'pg_restore.exe'
& $pgRestore --list $file > $null
if ($LASTEXITCODE -ne 0) { throw "Backup written but failed the integrity check: $file" }

Write-Host "Backup OK: $file ($([math]::Round((Get-Item $file).Length / 1MB, 1)) MB)"
