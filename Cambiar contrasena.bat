@echo off
setlocal
chcp 65001 >nul
title Contrasena del catalogo
cd /d "%~dp0"
set "PATH=%PATH%;%ProgramFiles%\nodejs"
node "scripts\clave.mjs"
if errorlevel 1 echo No se pudo cambiar. Abre primero "Iniciar catalogo.bat".
echo.
echo Presiona cualquier tecla para cerrar esta ventana.
pause >nul
