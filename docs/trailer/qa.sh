#!/bin/bash
# 3초 간격 프레임 → 3열 확인판 (qa_1.jpg, qa_2.jpg …)
f=$1; d=qa_frames; rm -rf $d; mkdir -p $d
ffmpeg -loglevel error -i "$f" -vf "fps=1/3,scale=640:360" -q:v 4 $d/%03d.jpg
ls $d/*.jpg > $d/list; split -l 12 $d/list $d/part_
i=1; for p in $d/part_*; do "$(dirname "$0")/sheet.sh" qa_$i.jpg $(cat $p); i=$((i+1)); done
ffprobe -v error -show_entries format=duration,bit_rate:stream=codec_name,profile,width,height,r_frame_rate,sample_rate,channels,bit_rate -of compact "$f"
