@echo off
setlocal
set "failed="
for %%B in (Microsoft\Edge Google\Chrome) do (
  reg query "HKCU\Software\%%B\NativeMessagingHosts\com.fenbi.study.lite" >nul 2>&1 && (
    reg delete "HKCU\Software\%%B\NativeMessagingHosts\com.fenbi.study.lite" /f || set "failed=1"
  )
)
if defined failed (
  echo Unregistration failed. See error above.
  pause
  exit /b 1
)
echo Unregistered for Edge and Chrome. Remove the extension in both browsers if installed.
pause
exit /b 0
