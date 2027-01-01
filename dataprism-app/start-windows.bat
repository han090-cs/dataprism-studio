@echo off
cd /d "%~dp0"
where py >nul 2>nul && (py serve.py & goto done)
where python >nul 2>nul && (python serve.py & goto done)
echo Python is not installed. Get it from https://www.python.org/downloads/ and tick "Add python.exe to PATH".
:done
pause
