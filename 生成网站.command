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
npm run build
echo "已在 public 文件夹生成网站。草稿不会出现在其中。网站仍在本机。"
open "$PWD/public"
