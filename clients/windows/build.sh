#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
dest="${OUTPUT_DIR:-$PWD/dist-build}"
mkdir -p "$dest"
go test .
go run ./resources
GOOS=windows GOARCH=amd64 CGO_ENABLED=0 go build -buildvcs=false -trimpath -ldflags="-s -w -H=windowsgui" -o "$dest/LuxorSTEMClubs-Windows.exe" .
