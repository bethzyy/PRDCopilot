@echo off
echo Starting PRD Copilot...
cd /d "%~dp0"
start http://localhost:8090
python -m http.server 8090
