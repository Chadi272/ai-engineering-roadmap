@echo off
rem Builds the app and opens it in your browser. Close this window to stop it.
cd /d "%~dp0"
if not exist node_modules (
  echo Installing the app's tools for the first time...
  call npm install
)
call npm run build
start "" http://localhost:4173
call npm run preview -- --port 4173
