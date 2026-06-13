@echo off
setlocal EnableDelayedExpansion
title accesoBarrios - CRM
cd /d "%~dp0"

echo.
echo  ================================================
echo   accesoBarrios - CRM
echo  ================================================
echo.

:: ── Verificar Node.js ────────────────────────────────────────────────────────
where node >nul 2>&1
if %errorlevel% neq 0 (
    echo  [INFO] Node.js no encontrado. Intentando instalar automaticamente...
    echo.
    where winget >nul 2>&1
    if %errorlevel% equ 0 (
        echo  Instalando Node.js via winget...
        echo.
        winget install --id OpenJS.NodeJS.LTS --accept-source-agreements --accept-package-agreements
        if %errorlevel% equ 0 (
            echo.
            echo  [OK] Node.js instalado. Cerra y volve a abrir este archivo para continuar.
        ) else (
            echo.
            echo  [ERROR] La instalacion automatica fallo.
            echo  Instala Node.js manualmente desde https://nodejs.org/en/download
            start https://nodejs.org/en/download
        )
    ) else (
        echo  [INFO] winget no disponible. Abriendo pagina de descarga...
        echo.
        echo  Instala Node.js desde:
        echo.
        echo    https://nodejs.org/en/download
        echo.
        echo  Una vez instalado, cerra y volve a abrir este archivo.
        start https://nodejs.org/en/download
    )
    echo.
    pause
    exit /b 1
)
echo  [OK] Node.js encontrado.
echo.

:: ── Instalar dependencias si no existen ──────────────────────────────────────
if not exist "node_modules" (
    echo  [INFO] Primera ejecucion - instalando dependencias...
    echo.
    npm install
    if %errorlevel% neq 0 (
        echo.
        echo  [ERROR] Fallo npm install.
        echo.
        pause
        exit /b 1
    )
    echo.
    echo  [OK] Dependencias instaladas.
    echo.
) else (
    echo  [OK] Dependencias ya instaladas.
    echo.
)

:: ── Liberar puerto 3000 si está ocupado ──────────────────────────────────────
for /f "tokens=5" %%P in ('netstat -ano ^| findstr /r ":3000 "') do (
    taskkill /F /PID %%P >nul 2>&1
)

echo  [INFO] Iniciando el panel en http://localhost:3000
echo  Presiona Ctrl+C para detener el servidor.
echo.

:: Abrir el navegador unos segundos despues de arrancar el servidor
start /b cmd /c "timeout /t 4 /nobreak >nul && start http://localhost:3000"

npm run dev

echo.
echo  El servidor se detuvo.
pause
exit /b 0
