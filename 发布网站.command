#!/bin/zsh
set -eu
cd "$(dirname "$0")"
export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"
if ! command -v node >/dev/null 2>&1 || ! node -e 'process.exit(parseInt(process.versions.node) >= 20 ? 0 : 1)'; then
  for node_path in "$HOME"/.nvm/versions/node/v*/bin/node(NOn); do
    if "$node_path" -e 'process.exit(parseInt(process.versions.node) >= 20 ? 0 : 1)'; then
      export PATH="$(dirname "$node_path"):$PATH"
      break
    fi
  done
fi
if ! command -v node >/dev/null 2>&1 || ! node -e 'process.exit(parseInt(process.versions.node) >= 20 ? 0 : 1)'; then
  echo "需要安装 Node.js 20 或更高版本。"
  read -r "?按回车退出。"
  exit 1
fi
if [[ ! -d node_modules/markdown-it || ! -d node_modules/yaml || ! -x node_modules/.bin/esbuild ]]; then
  npm ci --no-audit --no-fund
fi
echo "准备发布到 qpwlkq/blade-runner。未勾选草稿的内容会公开。"
npm run deploy -- --dry-run
read -r "?确认以上内容可以公开吗？输入 y 发布，其他键退出。 "
[[ "$REPLY" == [yY] ]] || exit 0
npm run deploy
echo "请在 https://github.com/qpwlkq/blade-runner/actions 查看部署进度。"
