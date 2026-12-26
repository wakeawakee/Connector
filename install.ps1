& {
  $ErrorActionPreference = 'Stop'
  function Receive-ConnectorDownload([string]$Uri, [string]$OutFile) {
    for ($attempt = 0; $attempt -lt 4; $attempt++) {
      try {
        Invoke-WebRequest -UseBasicParsing -Uri $Uri -OutFile $OutFile -TimeoutSec 180 -ErrorAction Stop
        return
      } catch {
        if ($attempt -eq 3) { throw }
        Start-Sleep -Seconds ([math]::Pow(2, $attempt))
      }
    }
  }
  $app = Join-Path $HOME '.connector-personal-app'
  $runtime = Join-Path $HOME '.connector-node-v24.24.0'
  $node = Join-Path $runtime 'node.exe'
  $entry = Join-Path $app 'personal.mjs'
  if (Test-Path -LiteralPath $app) {
    if (!(Test-Path -LiteralPath $node)) { $node = (Get-Command node.exe -ErrorAction Stop).Source }
    & $node $entry
    return
  }
  $cpu = if ($env:PROCESSOR_ARCHITEW6432) { $env:PROCESSOR_ARCHITEW6432 } else { $env:PROCESSOR_ARCHITECTURE }
  switch ($cpu) {
    'AMD64' { $arch='x64'; $digest='97cde0e6f2bfc44422cdb37ea507ca06f257b8bd70852ee532d44684e46561fc' }
    'ARM64' { $arch='arm64'; $digest='e182bd1026a6811c5ef22d8380dcc0bbb78006f752ee911f830f9b418e0da22f' }
    default { throw 'Use 64-bit Windows on x64 or ARM64.' }
  }
  $work = Join-Path $HOME ('.connector-setup-' + [guid]::NewGuid().ToString('N'))
  New-Item -ItemType Directory -Path $work | Out-Null
  Add-Type -AssemblyName System.IO.Compression.FileSystem
  $ProgressPreference = 'SilentlyContinue'
  try {
    if (!(Test-Path -LiteralPath $node)) {
      Write-Host "Downloading Node.js for Windows $arch..."
      $name = "node-v24.24.0-win-$arch"
      $archive = Join-Path $work 'node.zip'
      Receive-ConnectorDownload -Uri "https://nodejs.org/dist/v24.24.0/$name.zip" -OutFile $archive
      if ((Get-FileHash -LiteralPath $archive -Algorithm SHA256).Hash -ne $digest) { throw 'Node.js checksum mismatch.' }
      [IO.Compression.ZipFile]::ExtractToDirectory($archive, $work)
      [IO.Directory]::Move((Join-Path $work $name), $runtime)
    }
    Write-Host 'Downloading Connector...'
    $source = Join-Path $work 'app.zip'
    Receive-ConnectorDownload -Uri 'https://codeload.github.com/wakeawakee/Connector/zip/refs/heads/main' -OutFile $source
    [IO.Compression.ZipFile]::ExtractToDirectory($source, $work)
    & $node (Join-Path $work 'Connector-main\install.mjs')
    if ($LASTEXITCODE -ne 0) { throw 'Connector installation failed.' }
  } finally {
    Remove-Item -LiteralPath $work -Recurse -Force
  }
  & $node $entry
}
