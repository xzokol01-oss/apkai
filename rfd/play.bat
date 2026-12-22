@echo off
cd /d "%~dp0"
RFD.exe server --config GameConfig.toml --run_client
pause
