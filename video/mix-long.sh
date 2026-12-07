#!/bin/bash
# Langes Video (Englisch) fertigstellen: Bild + Sprache + Musik + Geräusche → Downloads/Raumplaner-Export
#   1) node render.mjs long --lang en          → out/raumplaner-long-en.mp4 und out/long-cues.json
#   2) python3 audio/score_long.py audio/long out/long-cues.json   → audio/long/music.wav, sfx.wav (numpy + scipy)
#   3) ./mix-long.sh                            (Sprachdatei audio/vo/vo-long-en.mp3 setzt bei 0,5 s ein)
set -euo pipefail
cd "$(dirname "$0")"
DEST="$HOME/Downloads/Raumplaner-Export"; mkdir -p "$DEST"; OUT="$DEST/raumplaner-long-en.mp4"
F="[3:a]aresample=48000,aformat=channel_layouts=stereo,adelay=500|500,volume=1.15,highpass=f=80,acompressor=threshold=-20dB:ratio=3:attack=5:release=120[vo];"
F+="[vo]asplit[vo1][vo2];"
F+="[1:a]volume=0.5[mu];[mu][vo1]sidechaincompress=threshold=0.035:ratio=7:attack=15:release=400[duck];"
F+="[2:a]volume=0.7[fx];"
F+="[duck][fx][vo2]amix=inputs=3:normalize=0,alimiter=limit=0.95,loudnorm=I=-14:TP=-1.5:LRA=9[a];"
F+="[0:v]noise=alls=2:allf=t,format=yuv420p[v]"
ffmpeg -y -loglevel error -i out/raumplaner-long-en.mp4 -i audio/long/music.wav -i audio/long/sfx.wav -i audio/vo/vo-long-en.mp3 \
  -filter_complex "$F" -map "[v]" -map "[a]" \
  -c:v libx264 -preset slow -crf 18 -profile:v high -tune film -maxrate 30M -bufsize 60M -r 30 -c:a aac -b:a 256k -ar 48000 -movflags +faststart -shortest "$OUT"
echo "fertig: $OUT"
