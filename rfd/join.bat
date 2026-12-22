@echo off
cd /d "%~dp0"
set /p HOST=Server IP: 
RFD.exe player -h %HOST% -p 2005
pause
