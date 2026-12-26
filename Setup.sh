#!/bin/bash
set -eu
umask 077
cd "$(dirname "$0")"
[[ $(uname -s) == Darwin ]] || { echo '仅适用于 macOS'; exit 1; }
host="$HOME/Library/Application Support/FenbiStudyLite/host"
case "${1:-}" in
  --unregister) "$host/Study" --unregister; exit ;;
  '') ;;
  *) echo 'bash Setup.sh [--unregister]'; exit 1 ;;
esac
command -v dotnet >/dev/null && dotnet --list-sdks | grep -q '^10\.' || { echo '请先安装 .NET 10 SDK'; exit 1; }
export DOTNET_CLI_TELEMETRY_OPTOUT=1 DOTNET_GENERATE_ASPNET_CERTIFICATE=false
mkdir -p "$host"
dotnet publish macos/Study.csproj -c Release --no-self-contained -o "$host"
"$host/Study" --register
echo 'Ready. 请加载或重新加载 extension 文件夹。'
