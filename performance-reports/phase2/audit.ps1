param(
    [Parameter(Mandatory)][string]$LighthouseCli,
    [Parameter(Mandatory)][ValidateSet("before","after")][string]$Phase,
    [Parameter(Mandatory)][int]$Port
)
$auditOptions = @("--quiet", "--chrome-flags=--headless --disable-gpu", "--output=json",
    "--only-categories=performance,accessibility,best-practices,seo", "--throttling-method=simulate")
foreach ($round in 1..3) {
    foreach ($device in "mobile","desktop") {
        $profile = if ($device -eq "desktop") { "--preset=desktop" } else { "--form-factor=mobile" }
        $path = Join-Path $PSScriptRoot "$Phase-$device-$round.json"
        node $LighthouseCli "http://127.0.0.1:$Port/" $profile @auditOptions "--output-path=$path"
        if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
    }
}
