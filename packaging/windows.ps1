[CmdletBinding()]
param(
    [string]$Identity = $env:STORE_IDENTITY,
    [string]$Publisher = $env:STORE_PUBLISHER,
    [string]$DisplayName = $env:STORE_DISPLAY_NAME,
    [string]$Version = '0.2.0.0',
    [switch]$TestIdentity,
    [switch]$ManifestOnly
)
$ErrorActionPreference = 'Stop'
if ($TestIdentity) {
    $Identity = 'Keepwise.Test'
    $Publisher = 'CN=KeepwiseTest'
    $DisplayName = 'Keepwise Test'
}
if (!$Identity -or !$Publisher -or !$DisplayName) { throw 'Set the three Partner Center product identity variables.' }
if ($Version -notmatch '^\d+\.\d+\.\d+\.0$') { throw 'Use a four-part version ending in zero.' }
$root = Split-Path $PSScriptRoot -Parent
$out = Join-Path $root 'src-tauri/target/msix'
$stage = Join-Path $out ([guid]::NewGuid().ToString())
New-Item -Path "$stage/Assets" -ItemType Directory -Force | Out-Null
foreach ($icon in 'StoreLogo','Square44x44Logo','Square150x150Logo') {
    Copy-Item -LiteralPath "$root/src-tauri/icons/$icon.png" -Destination "$stage/Assets"
}
[xml]$manifest = @'
<Package xmlns="http://schemas.microsoft.com/appx/manifest/foundation/windows10"
  xmlns:uap="http://schemas.microsoft.com/appx/manifest/uap/windows10"
  xmlns:rescap="http://schemas.microsoft.com/appx/manifest/foundation/windows10/restrictedcapabilities"
  IgnorableNamespaces="uap rescap">
  <Identity Name="" Publisher="" Version="" ProcessorArchitecture="x64" />
  <Properties>
    <DisplayName>Keepwise</DisplayName>
    <PublisherDisplayName>Publisher</PublisherDisplayName>
    <Logo>Assets\StoreLogo.png</Logo>
  </Properties>
  <Dependencies><TargetDeviceFamily Name="Windows.Desktop" MinVersion="10.0.19041.0" MaxVersionTested="10.0.26100.0" /></Dependencies>
  <Resources><Resource Language="en-us" /></Resources>
  <Applications>
    <Application Id="Keepwise" Executable="keepwise.exe" EntryPoint="Windows.FullTrustApplication">
      <uap:VisualElements DisplayName="Keepwise" Description="Plan household spending and bills offline"
        BackgroundColor="#121313" Square150x150Logo="Assets\Square150x150Logo.png" Square44x44Logo="Assets\Square44x44Logo.png" />
    </Application>
  </Applications>
  <Capabilities><rescap:Capability Name="runFullTrust" /></Capabilities>
</Package>
'@
$manifest.Package.Identity.SetAttribute('Name',$Identity)
$manifest.Package.Identity.SetAttribute('Publisher',$Publisher)
$manifest.Package.Identity.SetAttribute('Version',$Version)
$manifest.Package.Properties.PublisherDisplayName = $DisplayName
$manifest.Save("$stage/AppxManifest.xml")
if ($ManifestOnly) { Write-Output $stage; return }
Copy-Item -LiteralPath "$root/src-tauri/target/release/keepwise.exe" -Destination $stage
$tool = Get-ChildItem "${env:ProgramFiles(x86)}\Windows Kits\10\bin\*\x64\makeappx.exe" | Sort-Object FullName -Descending | Select-Object -First 1
if (!$tool) { throw 'Windows SDK MakeAppx.exe is required.' }
& $tool.FullName pack /d $stage /p "$out/$Identity-$Version-x64.msix" /o
if ($LASTEXITCODE) { throw 'MSIX validation or packaging failed.' }
