#!/usr/bin/env bash
# Renders the handover HTML documents in docs/handover/src to PDF with headless Chromium.
set -euo pipefail
cd "$(dirname "$0")"
out=pdf
mkdir -p "$out"
for f in src/*.html; do
  name=$(basename "$f" .html)
  case "$name" in
    01-*) pdf="AqionJobHunterAI_01_Technical-Architecture-and-API.pdf" ;;
    02-*) pdf="AqionJobHunterAI_02_Developer-Setup-Build-and-Migration.pdf" ;;
    03-*) pdf="AqionJobHunterAI_03_Product-Overview-and-Roadmap.pdf" ;;
    04-*) pdf="AqionJobHunterAI_04_Security-Privacy-and-Compliance.pdf" ;;
    *) pdf="$name.pdf" ;;
  esac
  chromium --headless=new --no-sandbox --disable-gpu --no-pdf-header-footer \
    --virtual-time-budget=15000 --run-all-compositor-stages-before-draw \
    --print-to-pdf="$out/$pdf" "file://$PWD/$f" 2>/dev/null
  echo "$out/$pdf"
done
