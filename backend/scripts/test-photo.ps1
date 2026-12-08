# Test end-to-end de la photo de profil (PowerShell 5.1 compatible : curl.exe)
$b = 'http://localhost:3000/api'
$ErrorActionPreference = 'Stop'

for ($i = 0; $i -lt 20; $i++) {
  try { Invoke-RestMethod 'http://localhost:3000/' -TimeoutSec 2 | Out-Null; break } catch { Start-Sleep -Milliseconds 500 }
}

$admin = Invoke-RestMethod "$b/auth/login" -Method POST -ContentType 'application/json' -Body '{"email":"admin@meteo-burundi.bi","password":"Admin@123"}'
$tok = $admin.data.token
$HA = @{ Authorization = "Bearer $tok" }
"1. Login OK | photo initiale = " + $(if ($admin.data.user.photo) { $admin.data.user.photo } else { 'null' })

# Petite image PNG valide (1x1)
$png = [Convert]::FromBase64String('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==')
$tmp = Join-Path $env:TEMP 'test-avatar.png'
[IO.File]::WriteAllBytes($tmp, $png)

# 2. Upload
$r = curl.exe -s -X POST "$b/auth/me/photo" -H "Authorization: Bearer $tok" -F "photo=@$tmp" | ConvertFrom-Json
"2. Upload OK | success=" + $r.success + " | photo=" + $r.data.photo
if (-not $r.success) { throw "upload echoue: $($r.message)" }

# 3. GET /auth/me
$me = Invoke-RestMethod "$b/auth/me" -Headers $HA
"3. GET /me | photo=" + $me.data.photo

# 4. Fichier statique
$static = Invoke-WebRequest ("http://localhost:3000" + $me.data.photo) -UseBasicParsing
"4. Statique /uploads | status=" + $static.StatusCode + " | type=" + $static.Headers['Content-Type']

# 5. Re-upload → ancien fichier supprime
$r2 = curl.exe -s -X POST "$b/auth/me/photo" -H "Authorization: Bearer $tok" -F "photo=@$tmp" | ConvertFrom-Json
$files = @(Get-ChildItem 'C:\Users\Nturo\Desktop\METEO-BURUNDI\backend\uploads\avatars')
"5. Re-upload OK | nouvelle photo=" + $r2.data.photo + " | fichiers disque=" + $files.Count + " (attendu : 1)"

# 6. Type invalide refuse
$txt = Join-Path $env:TEMP 'fake.txt'; Set-Content $txt 'hello' -NoNewline
$err = curl.exe -s -o NUL -w "%{http_code}" -X POST "$b/auth/me/photo" -H "Authorization: Bearer $tok" -F "photo=@$txt"
"6. Type invalide | status=" + $err + " (attendu : 400)"

# 7. Suppression
$del = Invoke-RestMethod "$b/auth/me/photo" -Method DELETE -Headers $HA
"7. DELETE OK | photo=" + $(if ($null -eq $del.data.photo -or $del.data.photo -eq '') { 'null' } else { $del.data.photo })

# 8. Fichiers restants
$left = @(Get-ChildItem 'C:\Users\Nturo\Desktop\METEO-BURUNDI\backend\uploads\avatars')
"8. Fichiers disque = " + $left.Count + " (attendu : 0)"

Remove-Item $tmp, $txt -ErrorAction SilentlyContinue
'DONE'
