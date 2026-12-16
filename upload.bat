@echo off
setlocal
rem Uploads the "dist" folder next to this file to GitHub (the live site).
rem Works in its own copy under LocalAppData, so this folder is never changed.
set "REPO=https://xdma1011@github.com/xdma1011/Inventory.git"
if defined INV_TEST_REPO set "REPO=%INV_TEST_REPO%"
set "WORK=%LOCALAPPDATA%\InventoryUpload"
if defined INV_TEST_WORK set "WORK=%INV_TEST_WORK%"
set "SRC=%~dp0dist"
set "BASEFILE=%WORK%\last-upload.txt"
set "BASE=69e8cdf"

where git >nul 2>nul || (echo [ERROR] Git is not installed. & goto fail)
if not exist "%SRC%\shared\app.js" (echo [ERROR] "dist" folder not found next to this file. & goto fail)
if not exist "%WORK%" mkdir "%WORK%"

echo [1/4] Getting the current version from GitHub...
if not exist "%WORK%\repo\.git" (
    git -c core.autocrlf=false clone -q "%REPO%" "%WORK%\repo" || goto fail
)
cd /d "%WORK%\repo" || goto fail
git config core.autocrlf false
git config user.name "xdma1011"
git config user.email "xdma1011@users.noreply.github.com"
git fetch -q origin main || goto fail
git checkout -q -B main origin/main --force || goto fail

if exist "%BASEFILE%" set /p BASE=<"%BASEFILE%"
git diff --quiet %BASE% origin/main -- dist
if errorlevel 1 (
    echo.
    echo [STOP] The site was changed on GitHub since your last upload from here:
    git diff --stat %BASE% origin/main -- dist
    echo Uploading now would overwrite those changes. Nothing was uploaded.
    goto fail
)

echo [2/4] Comparing files...
robocopy "%SRC%" "%WORK%\repo\dist" /E /NFL /NDL /NJH /NJS /NP >nul
if errorlevel 8 (echo [ERROR] Copy failed. & goto fail)
git add dist || goto fail
git diff --cached --quiet
if not errorlevel 1 (echo. & echo Nothing new to upload. The site already has these files. & goto done)
echo.
git diff --cached --stat
echo.
echo [3/4] Finish any open count first, or export a backup.
set "OK="
set /p "OK=Upload these files to the live site? (Y/N): "
if /i not "%OK%"=="Y" (echo Cancelled. Nothing was uploaded. & goto done)

echo [4/4] Uploading... (first time: sign in as xdma1011)
git commit -q -m "Update site files" || goto fail
git push -q origin HEAD:main || goto fail
for /f %%h in ('git rev-parse HEAD') do >"%BASEFILE%" echo %%h
echo.
echo DONE. Wait 1-2 minutes, close old tabs, then open the site again.

:done
echo.
pause
exit /b 0

:fail
echo.
echo NOT uploaded. Send a photo of this window if you need help.
pause
exit /b 1
