# Builds release\ellectroma.zip: everything the server needs, without passwords,
# tests or development tools. Run it from the project folder with PHP 8.4:
#   powershell -ExecutionPolicy Bypass -File scripts\package.ps1
$ErrorActionPreference = 'Stop'
$root = Split-Path $PSScriptRoot -Parent
$work = Join-Path ([IO.Path]::GetTempPath()) ('ellectroma-' + [guid]::NewGuid())
$zip = Join-Path $root 'release\ellectroma.zip'

function Assert-Success([string]$step) {
    if ($LASTEXITCODE -ne 0) { throw "$step failed." }
}

php -r 'exit(PHP_VERSION_ID >= 80400 ? 0 : 1);'
if ($LASTEXITCODE -ne 0) { throw 'This window uses an older PHP. Run the PHP 8.4 command from README.md first.' }

try {
    Push-Location (Join-Path $root 'frontend')
    npm run build
    Assert-Success 'The React build'
    Pop-Location

    # Only named folders are copied, so nothing private can slip in.
    New-Item -ItemType Directory -Force $work | Out-Null
    foreach ($folder in 'app', 'config', 'database', 'lang', 'public', 'resources', 'routes') {
        Copy-Item (Join-Path $root "backend\$folder") $work -Recurse
    }
    Get-ChildItem (Join-Path $work 'database') -Filter '*.sqlite*' | Remove-Item -Force
    foreach ($file in 'artisan', 'composer.json', 'composer.lock', '.env.production.example') {
        Copy-Item (Join-Path $root "backend\$file") $work
    }
    New-Item -ItemType Directory -Force (Join-Path $work 'bootstrap\cache') | Out-Null
    Copy-Item (Join-Path $root 'backend\bootstrap\*.php') (Join-Path $work 'bootstrap')
    foreach ($folder in 'app\private', 'framework\cache\data', 'framework\sessions', 'framework\views', 'logs') {
        New-Item -ItemType Directory -Force (Join-Path $work "storage\$folder") | Out-Null
    }

    composer install --working-dir $work --no-dev --optimize-autoloader --no-interaction --no-progress --quiet
    Assert-Success 'composer install'
    # Composer's post-install step writes files that belong to this computer.
    Get-ChildItem (Join-Path $work 'bootstrap\cache') -Filter '*.php' | Remove-Item -Force

    New-Item -ItemType Directory -Force (Split-Path $zip) | Out-Null
    if (Test-Path $zip) { Remove-Item $zip }
    # Windows' own tar writes paths that Linux servers understand.
    & "$env:SystemRoot\System32\tar.exe" -a -c -f $zip -C $work .
    Assert-Success 'Creating the zip'
    Write-Host "Ready: $zip"
}
finally {
    Set-Location $root
    if (Test-Path $work) { Remove-Item $work -Recurse -Force }
}
