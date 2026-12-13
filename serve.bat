@echo off
rem Local preview: serves this folder at http://127.0.0.1:8765/
cd /d "%~dp0"
start "" http://127.0.0.1:8765/
python -m http.server 8765 --bind 127.0.0.1
if errorlevel 1 (
  echo.
  echo Python was not found. Install it from https://www.python.org/ or run any other static file server in this folder.
  pause
)
