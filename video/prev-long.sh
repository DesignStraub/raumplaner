#!/bin/bash
# Kontaktbögen fürs lange Video (Zeitstempel ist im Bild): ./prev-long.sh OUTPREFIX
cd "$(dirname "$0")"
OUT=${1:-/private/tmp/claude-501/lv}; mkdir -p "$OUT"; rm -f "$OUT"/sheet*.jpg
ffmpeg -y -loglevel error -pattern_type glob -i 'frames/long-*.jpg' -vf "scale=480:270,tile=4x5:padding=4" "$OUT/sheet%02d.jpg"
ls "$OUT"/sheet*.jpg
