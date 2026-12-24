#!/bin/bash
# 依序算完所有連續畫面；一次只跑一段（16GB 記憶體同時跑多段會不足）。重跑會從缺的畫面接續。
# 用法：PY=有裝 bpy 5.3、scikit-image、scipy 的 python 路徑 ./run.sh
cd "$(dirname "$0")" || exit 1
export PYTHONDONTWRITEBYTECODE=1
for x in tear pound wrap soak powder steam; do
  for try in 1 2 3; do nice -n 10 "$PY" frames.py $x ../../.frames 1600 32 all 2>&1 | grep -E '共|建模|Error' && [ "${PIPESTATUS[0]}" = 0 ] && break; done
done
echo 全部結束 "$(ls ../../.frames/*.png | wc -l)" 張
