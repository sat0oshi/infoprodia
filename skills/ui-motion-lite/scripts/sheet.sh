#!/usr/bin/env bash
# Contact sheet of a video: frames at a fixed rate in a grid, read left to right, top to bottom.
#   bash sheet.sh video.mp4 out.jpg [fps=4] [columns=8] [width=320] [start=0] [length=to the end]
# Cell k shows the frame at start + k/fps seconds.
set -euo pipefail
case "${1:-}" in -h|--help|"") sed -n '2,4p' "$0" | sed 's/^# \{0,1\}//'; exit 0;; esac
in=${1:?video}; out=${2:?out.jpg}; fps=${3:-4}; cols=${4:-8}; w=${5:-320}; ss=${6:-0}; len=${7:-}
dur=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$in")
span=${len:-$(python3 -c "print(max(0.0, $dur - $ss))")}
n=$(python3 -c "import math; print(max(1, math.ceil($span * $fps)))")
rows=$(( (n + cols - 1) / cols ))
ffmpeg -v error -y -ss "$ss" -t "$span" -i "$in" \
  -vf "fps=$fps,scale=$w:-2,tile=${cols}x${rows}:padding=4:color=white" -frames:v 1 "$out"
echo "$out: $n frames, ${cols}x${rows}, cell k = ${ss}s + k/${fps}s"
