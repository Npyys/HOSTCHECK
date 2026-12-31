@echo off
setlocal EnableExtensions
chcp 65001 >nul
cd /d "%~dp0"

set "PY_CMD="
where py >nul 2>nul
if not errorlevel 1 (
  py -3 -c "import sys; sys.exit(0 if sys.version_info >= (3,10) else 1)" >nul 2>nul
  if not errorlevel 1 set "PY_CMD=py -3"
)
if not defined PY_CMD (
  where python >nul 2>nul
  if not errorlevel 1 (
    python -c "import sys; sys.exit(0 if sys.version_info >= (3,10) else 1)" >nul 2>nul
    if not errorlevel 1 set "PY_CMD=python"
  )
)

if not defined PY_CMD (
  echo [错误] 未检测到 Python 3.10 或更高版本。
  echo        请先安装 Python 3.10+，安装时勾选 "Add Python to PATH"。
  echo        https://www.python.org/downloads/
  if not "%~1"=="--version" pause
  exit /b 1
)

if not exist "app.py" (
  echo [错误] 当前目录缺少 app.py，请在 HOSTCHECK 发布目录内运行本脚本。
  if not "%~1"=="--version" pause
  exit /b 1
)
if not exist "html\index.html" (
  echo [错误] 当前目录缺少 html\index.html，请完整解压发布包后再运行。
  if not "%~1"=="--version" pause
  exit /b 1
)
if not exist "css\styles.css" (
  echo [错误] 当前目录缺少 css\styles.css，请完整解压发布包后再运行。
  if not "%~1"=="--version" pause
  exit /b 1
)
if not exist "js\main.js" (
  echo [错误] 当前目录缺少 js\main.js，请完整解压发布包后再运行。
  if not "%~1"=="--version" pause
  exit /b 1
)

%PY_CMD% app.py %*
set "RC=%ERRORLEVEL%"

if not "%~1"=="--version" (
  echo.
  echo 本机服务已停止。按任意键关闭窗口...
  pause >nul
)
exit /b %RC%