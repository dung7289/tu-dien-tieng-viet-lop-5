@echo off
chcp 65001 >nul
setlocal

cd /d "%~dp0"
if errorlevel 1 (
  echo [LỖI] Không thể chuyển vào thư mục ứng dụng.
  pause
  exit /b 1
)

where node >nul 2>nul
if errorlevel 1 goto :fallback_file

set "APP_PORT=5176"
if not "%PORT%"=="" set "APP_PORT=%PORT%"
set "PORT=%APP_PORT%"
set "APP_URL=http://127.0.0.1:%APP_PORT%"

node -e "fetch('http://127.0.0.1:'+process.argv[1]+'/api/health',{signal:AbortSignal.timeout(800)}).then(async r=>{if(!r.ok)process.exit(2);const d=await r.json().catch(()=>null);process.exit(d&&d.ok===true&&d.app==='TuDienTiengVietLop5'?0:2);}).catch(e=>{if(e&&e.cause&&e.cause.code==='ECONNREFUSED')process.exit(1);process.exit(3);});" "%APP_PORT%"
set "HEALTH_CODE=%errorlevel%"

if "%HEALTH_CODE%"=="0" goto :open_url
if not "%HEALTH_CODE%"=="1" goto :fallback_file

echo Đang khởi động Từ điển Ngữ pháp Tiếng Việt Lớp 5 tại %APP_URL%...
start "Từ điển Tiếng Việt Lớp 5 (%APP_PORT%)" /min cmd /c "node server.mjs || (echo. & echo [LỖI] Máy chủ dừng đột ngột. & pause)"

node -e "const port=process.argv[1];const deadline=Date.now()+8000;(async function poll(){try{const r=await fetch('http://127.0.0.1:'+port+'/api/health',{signal:AbortSignal.timeout(600)});if(r.ok){const d=await r.json().catch(()=>null);if(d&&d.ok===true)process.exit(0);}}catch{}if(Date.now()>=deadline)process.exit(1);setTimeout(poll,200);})();" "%APP_PORT%"
if errorlevel 1 goto :fallback_file

:open_url
start "" "%APP_URL%"
exit /b 0

:fallback_file
echo Đang mở trực tiếp tệp index.html trên trình duyệt...
start "" "%~dp0index.html"
exit /b 0
