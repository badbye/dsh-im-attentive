#!/usr/bin/env bash
set -euo pipefail
cd "$(git rev-parse --show-toplevel)"
git diff --quiet HEAD -- || { echo "请先提交所有修改" >&2; exit 1; }
git fetch origin release
version=$(node -p "require('./package.json').version")
previous=$(git show origin/release:package.json | node -p "JSON.parse(require('fs').readFileSync(0,'utf8')).version")
test "$version" != "$previous" || { echo "请先递增版本号" >&2; exit 1; }
index_dir=$(mktemp -d)
trap 'rm -f -- "${index_dir:?}/index"; rmdir -- "$index_dir"' EXIT
export GIT_INDEX_FILE="$index_dir/index"
git read-tree --empty
for file in package.json README.md icon.svg cordis.patch.yml; do
  git update-index --add --cacheinfo "100644,$(git rev-parse "HEAD:$file"),$file"
done
git read-tree --prefix=locale/ HEAD:locale
for pkg in decision history receipt; do
  git read-tree --prefix="$pkg/" "HEAD:$pkg"
  git read-tree --prefix="node_modules/dsh-im-attentive-$pkg/" "HEAD:$pkg"
done
commit=$(git commit-tree "$(git write-tree)" -p origin/release -p HEAD -m "Release $version")
echo "git push origin $commit:refs/heads/release"
echo "git+https://github.com/badbye/dsh-im-attentive.git#$commit"
