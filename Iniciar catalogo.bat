@echo off
setlocal
chcp 65001 >nul
title Catalogo de productos
cd /d "%~dp0"

where node >nul 2>nul
if not errorlevel 1 goto iniciar

echo Node.js no esta instalado. Se va a instalar ahora.
echo Si Windows pide permiso, acepta.
where winget >nul 2>nul
if errorlevel 1 goto sin_node
winget install --id OpenJS.NodeJS.LTS -e --accept-source-agreements --accept-package-agreements
set "PATH=%ProgramFiles%\nodejs;%PATH%"
where node >nul 2>nul
if errorlevel 1 goto sin_node

:iniciar
node "scripts\iniciar.mjs" %*
if errorlevel 1 goto error
echo.
echo Presiona cualquier tecla para cerrar esta ventana.
pause >nul
exit /b 0

:sin_node
echo.
echo No se pudo instalar Node.js automaticamente.
echo Descarga la version LTS en https://nodejs.org, instalala
echo y vuelve a abrir este archivo.
echo.
echo Presiona cualquier tecla para cerrar esta ventana.
pause >nul
exit /b 1

:error
echo.
echo El catalogo no pudo iniciar o se cerro con un error.
echo Revisa el mensaje de arriba.
echo.
echo Presiona cualquier tecla para cerrar esta ventana.
pause >nul
exit /b 1
