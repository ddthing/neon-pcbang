// Bundle a tree-shaken, minified Three.js for the static tycoon page (public/ is served as-is, no bundler).
// Usage: node scripts/build-three-vendor.mjs   (after `npm install`; re-run when bumping the `three` dependency)
import { build } from "esbuild";
import { readFileSync, mkdirSync, copyFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const root = new URL("../", import.meta.url);
const outDir = new URL("public/vendor/three/", root);
mkdirSync(outDir, { recursive: true });
const { version } = JSON.parse(readFileSync(new URL("node_modules/three/package.json", root), "utf8"));

await build({
  entryPoints: [fileURLToPath(new URL("scripts/three-vendor-entry.mjs", root))],
  outfile: fileURLToPath(new URL("three.min.js", outDir)),
  bundle: true,
  format: "esm",
  minify: true,
  target: "es2020",
  legalComments: "none",
  banner: { js: `/* three.js r${version.split(".")[1]} (${version}) subset · MIT License · https://threejs.org/ · see LICENSE */` },
});
copyFileSync(new URL("node_modules/three/LICENSE", root), new URL("LICENSE", outDir));
console.log(`three ${version} -> public/vendor/three/three.min.js`);
