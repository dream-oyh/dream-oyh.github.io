#!/usr/bin/env bash
set -euo pipefail

# Only stage dataset files and their linked markdown slot files so unfinished blog drafts are not committed.
git add \
  src/.vuepress/data/meta.json \
  src/.vuepress/data/games.json \
  src/.vuepress/data/games.ts \
  src/.vuepress/data/music_albums.json \
  src/.vuepress/data/music_singles.json \
  src/.vuepress/data/music.ts \
  src/.vuepress/data/readBooks_zh.json \
  src/.vuepress/data/readBooks_zh.ts \
  src/.vuepress/data/readBooks_en.json \
  src/.vuepress/data/readBooks_en.ts \
  src/.vuepress/types/game.ts \
  src/.vuepress/types/music.ts \
  src/articles/game.md \
  src/articles/music.md \
  src/articles/read.md

if git diff --cached --quiet; then
  echo "No dataset changes to commit."
  exit 0
fi

TIMESTAMP=$(date "+%Y-%m-%d %H:%M:%S")
git commit -m "update dataset ${TIMESTAMP}"
git push git@github.com:dream-oyh/dream-oyh.github.io.git code_hope
