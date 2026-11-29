param(
  [Parameter(Mandatory)][string] $InputApk,
  [Parameter(Mandatory)][string] $OutputApk,
  [Parameter(Mandatory)][string] $KeyStore,
  [Parameter(Mandatory)][string] $ApkSigner,
  [string] $LegacyKeyStore,
  [string] $UpgradeApk
)

$ErrorActionPreference = 'Stop'
if (!$env:FITNESS_SIGNING_PASSWORD) { throw 'Set FITNESS_SIGNING_PASSWORD before signing.' }
if ([bool]$LegacyKeyStore -ne [bool]$UpgradeApk) {
  throw 'Provide both LegacyKeyStore and UpgradeApk to build an Android 13+ upgrade.'
}

function Invoke-ApkSigner {
  & $ApkSigner @args
  if ($LASTEXITCODE -ne 0) { throw "apksigner exited with code $LASTEXITCODE" }
}

$releaseSigner = @('--ks', $KeyStore, '--ks-key-alias', 'fitness-tracker', '--ks-pass', 'env:FITNESS_SIGNING_PASSWORD')
Invoke-ApkSigner sign @releaseSigner --v4-signing-enabled false --out $OutputApk $InputApk
Invoke-ApkSigner verify --verbose --print-certs $OutputApk

if ($UpgradeApk) {
  $legacySigner = @('--ks', $LegacyKeyStore, '--ks-key-alias', 'androiddebugkey', '--ks-pass', 'pass:android')
  $lineage = [System.IO.Path]::GetTempFileName()
  try {
    Invoke-ApkSigner rotate --out $lineage --old-signer @legacySigner --new-signer @releaseSigner
    Invoke-ApkSigner sign @legacySigner --next-signer @releaseSigner --lineage $lineage --rotation-min-sdk-version 33 --v4-signing-enabled false --out $UpgradeApk $InputApk
    Invoke-ApkSigner verify --verbose --print-certs $UpgradeApk
  } finally {
    Remove-Item -LiteralPath $lineage
  }
}
