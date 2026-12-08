# Test PUT /auth/me : nom + email (avec securite mot de passe actuel)
$b = 'http://localhost:3000/api'
$ErrorActionPreference = 'Stop'

for ($i = 0; $i -lt 20; $i++) {
  try { Invoke-RestMethod 'http://localhost:3000/' -TimeoutSec 2 | Out-Null; break } catch { Start-Sleep -Milliseconds 500 }
}

$admin = Invoke-RestMethod "$b/auth/login" -Method POST -ContentType 'application/json' -Body '{"email":"admin@meteo-burundi.bi","password":"Admin@123"}'
$tok = $admin.data.token
$HA = @{ Authorization = "Bearer $tok" }
$origEmail = $admin.data.user.email
"1. Login OK | email=" + $origEmail + " | nom=" + $admin.data.user.full_name

function Put($body) {
  try {
    $r = Invoke-RestMethod "$b/auth/me" -Method PUT -ContentType 'application/json' -Headers $script:HA -Body $body
    return @{ code = 200; ok = $r.success; msg = $r.message; data = $r.data }
  } catch {
    $resp = $_.Exception.Response
    $code = [int]$resp.StatusCode
    $stream = $resp.GetResponseStream()
    $reader = New-Object IO.StreamReader($stream)
    $j = $reader.ReadToEnd() | ConvertFrom-Json
    return @{ code = $code; ok = $false; msg = $j.message; data = $null }
  }
}

# 2. Nom seul
$r = Put '{"full_name":"Admin Météo Burundi"}'
"2. Nom seul | status=" + $r.code + " | ok=" + $r.ok + " | nom=" + $r.data.full_name

# 3. Email sans mot de passe actuel → 400 attendu
$r = Put '{"email":"nouvel-admin@meteo-burundi.bi"}'
"3. Email sans mdp actuel | status=" + $r.code + " (attendu 400) | " + $r.msg

# 4. Email avec mdp actuel faux → 400 attendu
$r = Put '{"email":"nouvel-admin@meteo-burundi.bi","current_password":"MauvaisMotDePasse1"}'
"4. Email avec mdp faux | status=" + $r.code + " (attendu 400) | " + $r.msg

# 5. Email deja pris (demo) → 409 attendu
$r = Put '{"email":"demo@meteo-burundi.bi","current_password":"Admin@123"}'
"5. Email deja pris | status=" + $r.code + " (attendu 409) | " + $r.msg

# 6. Email valide + mdp actuel → 200
$r = Put '{"email":"nouvel-admin@meteo-burundi.bi","current_password":"Admin@123"}'
"6. Changement email | status=" + $r.code + " (attendu 200) | email=" + $r.data.email

# 7. Nouveau login avec le nouvel email
try {
  $re = Invoke-RestMethod "$b/auth/login" -Method POST -ContentType 'application/json' -Body '{"email":"nouvel-admin@meteo-burundi.bi","password":"Admin@123"}'
  "7. Login nouvel email | OK | email=" + $re.data.user.email
} catch { "7. ERREUR login nouvel email" }

# 8. Restauration de l'email d'origine
$r = Put ('{"email":"' + $origEmail + '","current_password":"Admin@123"}')
"8. Restauration | status=" + $r.code + " | email=" + $r.data.email

# 9. Verification finale
$me = Invoke-RestMethod "$b/auth/me" -Headers $HA
"9. GET /me final | email=" + $me.data.email + " | nom=" + $me.data.full_name

'DONE'
