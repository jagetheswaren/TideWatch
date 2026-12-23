$ErrorActionPreference = 'Continue'
$root = 'C:\Users\jaget\Desktop\G-W'
New-Item -ItemType Directory -Force "$root/logs" | Out-Null

# Start backend on port 5000 (detached, persists after this shell exits)
Start-Process -NoNewWindow -FilePath 'npm' -ArgumentList 'run','dev:server' -WorkingDirectory $root -RedirectStandardOutput "$root/logs/backend.log" -RedirectStandardError "$root/logs/backend.log" -PassThru | Out-Null
Start-Sleep -Seconds 2

# Start web dev server on port 5173 (detached)
Start-Process -NoNewWindow -FilePath 'npm' -ArgumentList 'run','dev:web' -WorkingDirectory $root -RedirectStandardOutput "$root/logs/web.log" -RedirectStandardError "$root/logs/web.log" -PassThru | Out-Null

"TideWatch dev servers launched. Backend:5000, Web:5173"
