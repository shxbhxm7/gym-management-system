@echo off
cd /d "%~dp0"
node demo.cjs
if errorlevel 1 pause
