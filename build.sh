#!/bin/bash
# douyin-live-capture 自动打包（CRX：Chrome + Edge）
set -e

echo "=== 1. 准备干净打包目录 ==="
BUILD_DIR="$RUNNER_TEMP/extension-build"
mkdir -p "$BUILD_DIR/icons"

for f in manifest.json background.js bridge.js content.js popup.css popup.html popup.js proto_decoder.js; do
  cp "$GITHUB_WORKSPACE/$f" "$BUILD_DIR/$f"
done
cp "$GITHUB_WORKSPACE"/icons/icon16.png "$GITHUB_WORKSPACE"/icons/icon48.png "$GITHUB_WORKSPACE"/icons/icon128.png "$BUILD_DIR/icons/"

echo "=== 2. 还原私钥 ==="
if [ -n "$CRX_PRIVATE_KEY" ]; then
  echo "$CRX_PRIVATE_KEY" > "$RUNNER_TEMP/key.pem"
  KEY_ARG="--pack-extension-key=$RUNNER_TEMP/key.pem"
  echo "私钥已还原（扩展 ID 稳定）"
else
  KEY_ARG=""
  echo "⚠️ 未配置 CRX_PRIVATE_KEY，扩展 ID 每次构建会变"
fi

echo "=== 3. 读取版本号 ==="
VERSION=$(grep -oP '"version":\s*"\K[^"]+' "$BUILD_DIR/manifest.json")
echo "版本: $VERSION"

echo "=== 4. 打包 CRX ==="
cd "$RUNNER_TEMP"
google-chrome-stable --pack-extension="$BUILD_DIR" $KEY_ARG --no-message-box

echo "=== 5. 复制为 Chrome / Edge 两个命名 ==="
mkdir -p "$GITHUB_WORKSPACE/dist"
cp "$RUNNER_TEMP/extension-build.crx" "$GITHUB_WORKSPACE/dist/douyin-live-capture-chrome-v$VERSION.crx"
cp "$RUNNER_TEMP/extension-build.crx" "$GITHUB_WORKSPACE/dist/douyin-live-capture-edge-v$VERSION.crx"

echo "=== 完成 ==="
ls -lh "$GITHUB_WORKSPACE/dist/"