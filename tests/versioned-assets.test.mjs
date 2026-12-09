// 12-09 성능 점검: 게임 코드를 /_v/<빌드>/ 주소로 불러 배포 사이엔 다시 확인하지 않는다.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { VERSIONED_PATH, versionGameHtml } from "../lib/versioned-assets.mjs";

const read = (p) => readFileSync(new URL("../" + p, import.meta.url), "utf8");

test("game page script, module and stylesheet URLs get the build prefix; other links do not", () => {
  const html = read("app/cafe.html");
  const out = versionGameHtml(html, "abc1234");
  assert.match(out, /<script src="\/_v\/abc1234\/app\.js" type="module">/);
  assert.match(out, /<link rel="modulepreload" href="\/_v\/abc1234\/vendor\/three\/three\.min\.js">/);
  assert.match(out, /<link rel="stylesheet" href="\/_v\/abc1234\/tycoon-v2\.css">/);
  assert.match(out, /<script src="\/_v\/abc1234\/boot-guard\.js">/);
  assert.doesNotMatch(out, /(?:src|href)="\.\/[^"]+\.(?:m?js|css)"/, "every local game code URL is versioned");
  assert.match(out, /href="\.\/favicon\.ico"/);
  assert.match(out, /href="https:\/\/fonts\.googleapis\.com/);
  assert.equal(versionGameHtml(html, ""), html);
  assert.equal(versionGameHtml(html, "../x"), html);
  assert.deepEqual(VERSIONED_PATH.exec("/_v/abc1234/vendor/three/three.min.js").slice(1), ["abc1234", "vendor/three/three.min.js"]);
});

test("game modules use only relative imports (absolute ones would load an unversioned second copy)", () => {
  const files = readdirSync(new URL("../public/", import.meta.url)).filter((f) => /\.m?js$/.test(f));
  for (const f of files) {
    assert.doesNotMatch(read("public/" + f), /(?:\bfrom\s*|\bimport\s*\(\s*)["'`]\//, f);
  }
  assert.doesNotMatch(read("public/tycoon-v2.css"), /url\(["']?\.\//, "CSS must not use ./ URLs (they would resolve under /_v/)");
});

test("worker serves versioned paths immutable and keeps cache rules on 304", () => {
  const src = read("worker/index.ts");
  assert.match(src, /VERSIONED_PATH\.exec\(pathname\)/);
  assert.match(src, /private, max-age=31536000, immutable/);
  assert.match(src, /assetResponse\.status === 200 \|\| assetResponse\.status === 304/);
  assert.match(src, /versionGamePage\(response, env\)/);
});
