#!/bin/sh
# Build and copy into the site. Run from roshan/source:  sh deploy.sh "commit message"
set -e
python3 scripts/build2.py >/dev/null
python3 scripts/build_demo.py >/dev/null
cp out/fb/index.html ../index.html
cp out/index.html ../demo/index.html
cp out/demo.html ../demo/test.html
cd .. && git add -A && git commit -qm "$1" && git push -q
echo "pushed. now update the two artifacts from source/out/index.html (main) and source/out/demo.html (demo)"
