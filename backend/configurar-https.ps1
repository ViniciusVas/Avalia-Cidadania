#requires -Version 7.4
using namespace System.Security.Cryptography
using namespace System.Security.Cryptography.X509Certificates
using namespace System.Security.AccessControl
using namespace System.Security.Principal

param(
    [Parameter(Mandatory)][ipaddress]$Endereco,
    [ValidateRange(1, 65535)][int]$Porta = 3443,
    [switch]$Renovar
)

$ErrorActionPreference = 'Stop'
$ip = $Endereco.IPAddressToString
if ($Endereco.AddressFamily -ne 'InterNetwork' -or [ipaddress]::IsLoopback($Endereco) -or
    !(Get-NetIPAddress -AddressFamily IPv4 -IPAddress $ip -ErrorAction SilentlyContinue)) {
    throw 'Informe o IPv4 desta máquina na rede dos participantes.'
}

$envPath = Join-Path $PSScriptRoot '.env'
$config = [IO.File]::ReadAllText($envPath)
if ($config -match '(?m)^LAN_HTTPS_ORIGIN=.' -and !$Renovar) {
    throw 'O HTTPS já está configurado. Use -Renovar para emitir outro certificado.'
}

# A pasta da chave do servidor fica fora do projeto e da sincronização do OneDrive.
$directory = Join-Path $env:LOCALAPPDATA "AvaliaCidadania/https/$([guid]::NewGuid())"
$acl = [DirectorySecurity]::new()
$acl.SetAccessRuleProtection($true, $false)
$acl.AddAccessRule([FileSystemAccessRule]::new(
    [WindowsIdentity]::GetCurrent().User, 'FullControl', 'ContainerInherit,ObjectInherit', 'None', 'Allow'))
[void][IO.Directory]::CreateDirectory((Split-Path $directory))
[void][IO.FileSystemAclExtensions]::Create([IO.DirectoryInfo]::new($directory), $acl)

$authorityKey = [RSA]::Create(3072)
$serverKey = [RSA]::Create(2048)
$start = [DateTimeOffset]::UtcNow.AddHours(-1)
$expires = $start.AddDays(365)
try {
    $authorityRequest = [CertificateRequest]::new('CN=Avalia Cidadania CA Local', $authorityKey, 'SHA256', [RSASignaturePadding]::Pkcs1)
    $authorityRequest.CertificateExtensions.Add([X509BasicConstraintsExtension]::new($true, $true, 0, $true))
    $authorityRequest.CertificateExtensions.Add([X509KeyUsageExtension]::new([X509KeyUsageFlags]::KeyCertSign, $true))
    $authorityRequest.CertificateExtensions.Add([X509SubjectKeyIdentifierExtension]::new($authorityRequest.PublicKey, $false))
    $authority = $authorityRequest.CreateSelfSigned($start, $expires.AddDays(1))

    $serverRequest = [CertificateRequest]::new("CN=$ip", $serverKey, 'SHA256', [RSASignaturePadding]::Pkcs1)
    $names = [SubjectAlternativeNameBuilder]::new()
    $names.AddIpAddress($Endereco)
    $serverRequest.CertificateExtensions.Add($names.Build())
    $serverRequest.CertificateExtensions.Add([X509BasicConstraintsExtension]::new($false, $false, 0, $true))
    $serverRequest.CertificateExtensions.Add([X509KeyUsageExtension]::new('DigitalSignature,KeyEncipherment', $true))
    $usages = [OidCollection]::new()
    [void]$usages.Add([Oid]::new('1.3.6.1.5.5.7.3.1'))
    $serverRequest.CertificateExtensions.Add([X509EnhancedKeyUsageExtension]::new($usages, $false))
    $serverRequest.CertificateExtensions.Add([X509AuthorityKeyIdentifierExtension]::CreateFromCertificate($authority, $true, $false))
    $server = $serverRequest.Create($authority, $start, $expires, [RandomNumberGenerator]::GetBytes(16))

    $caPath = Join-Path $directory 'Avalia-Cidadania-CA.cer'
    $certPath = Join-Path $directory 'servidor.pem'
    $keyPath = Join-Path $directory 'servidor-chave.pem'
    [IO.File]::WriteAllBytes($caPath, $authority.Export([X509ContentType]::Cert))
    [IO.File]::WriteAllText($certPath, $server.ExportCertificatePem())
    [IO.File]::WriteAllText($keyPath, $serverKey.ExportPkcs8PrivateKeyPem())
} finally {
    if ($server) { $server.Dispose() }
    if ($authority) { $authority.Dispose() }
    $serverKey.Dispose()
    $authorityKey.Dispose()
}

$origin = "https://${ip}:$Porta"
$config = [regex]::Replace($config, '(?m)^LAN_HTTPS_(?:ORIGIN|CERT|KEY)=[^\r\n]*(?:\r?\n|$)', '')
$lines = @($config.TrimEnd(), "LAN_HTTPS_ORIGIN=$origin",
    ('LAN_HTTPS_CERT="' + $certPath.Replace('\', '/') + '"'),
    ('LAN_HTTPS_KEY="' + $keyPath.Replace('\', '/') + '"'), '')
$tempPath = "$envPath.$([guid]::NewGuid())"
try {
    [IO.File]::WriteAllLines($tempPath, $lines)
    [IO.File]::Move($tempPath, $envPath, $true)
} finally {
    if ([IO.File]::Exists($tempPath)) { [IO.File]::Delete($tempPath) }
}

Write-Output "HTTPS: $origin"
Write-Output "Certificado público para os celulares: $caPath"
Write-Output "SHA-256: $((Get-FileHash -LiteralPath $caPath -Algorithm SHA256).Hash)"
Write-Output "Válido até: $($expires.ToLocalTime().ToString('yyyy-MM-dd'))"
