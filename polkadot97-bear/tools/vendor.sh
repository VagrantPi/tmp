#!/bin/sh
# 把 three.js 用到的部分打包成一個小檔：vendor.sh（需要 npx，會抓 three 0.188.0 和 esbuild）。js/main.js 多用了別的類別時，加進下面的清單再跑一次
set -e; out="$(cd "$(dirname "$0")/.." && pwd)/vendor"; tmp="$(mktemp -d)"; cd "$tmp"; npm init -y >/dev/null; npm i --silent three@0.188.0 esbuild@0.25.12
cat > in.js <<'JS'
export { Color, DirectionalLight, HemisphereLight, Mesh, PerspectiveCamera, PlaneGeometry, Raycaster, Scene, ShadowMaterial, Vector2, WebGLRenderer } from 'three';
export { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
JS
npx esbuild in.js --bundle --minify --format=esm --legal-comments=inline --outfile="$out/three.min.js"; cp node_modules/three/LICENSE "$out/three.LICENSE"
