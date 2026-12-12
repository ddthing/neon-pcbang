#!/bin/bash
# 장면 6개를 3개씩 병렬 렌더 (작업 폴더에서 실행: cd docs/trailer/work && ../runall.sh)
here="$(cd "$(dirname "$0")" && pwd)"
printf "%s\n" s8_national s5_staff s3_ops s9_end s2_after s1_before | xargs -P 3 -I{} sh -c "node '$here/render.cjs' {} > full_{}.log 2>&1; echo \"{} exit \$?\""
