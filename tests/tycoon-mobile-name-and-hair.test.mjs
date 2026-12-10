import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const root = new URL("../", import.meta.url);
const read = (p) => readFileSync(new URL(p, root), "utf8");

test("mobile guest detail popup keeps full guest name unclipped and wraps role cleanly", () => {
  const css = read("public/tycoon-v2.css");

  // 1) Base desktop header keeps strong unshrinking and lets role absorb overflow
  assert.match(css, /\.tv2-dlg-head strong\s*\{[^}]*flex:\s*0 0 auto;[^}]*\}/);
  assert.match(css, /\.tv2-dlg-role\s*\{[^}]*flex:\s*1 1 auto;[^}]*text-overflow:\s*ellipsis;[^}]*\}/);

  // 2) Global flex-shrink:0 list no longer pins .tv2-dlg-role
  const nowrapBlock = css.match(/#tycoon-v2-root :is\(([^)]+)\)\s*\{\s*white-space:\s*nowrap;\s*flex-shrink:\s*0;\s*\}/);
  assert.ok(nowrapBlock, "global nowrap flex-shrink:0 block exists");
  assert.doesNotMatch(nowrapBlock[1], /\.tv2-dlg-role\b/);

  // 3) Mobile breakpoint stacks name on row 1 and role on row 2 beside close button
  const mobileStart = css.indexOf("@media (max-width: 768px)");
  assert.ok(mobileStart >= 0);
  const mobileSection = css.slice(mobileStart, mobileStart + 5000);
  assert.match(mobileSection, /\.tv2-dlg-head\s*\{[^}]*display:\s*grid;[^}]*grid-template-columns:\s*minmax\(0,\s*1fr\)\s*36px;/);
  assert.match(mobileSection, /\.tv2-dlg-head strong\s*\{[^}]*grid-column:\s*1;[^}]*grid-row:\s*1;[^}]*white-space:\s*normal;/);
  assert.match(mobileSection, /\.tv2-dlg-role\s*\{[^}]*grid-column:\s*1;[^}]*grid-row:\s*2;[^}]*white-space:\s*normal;/);
  assert.match(mobileSection, /\.tv2-dlg-close\s*\{[^}]*grid-column:\s*2;[^}]*grid-row:\s*1 \/ span 2;/);
});

test("human hair attaches to the exact head transform matrix with dome clearance above skin head", () => {
  const src = read("public/tycoon-renderer.js");

  // 1) hairAndHatParts accepts dy offset and increases base hair dome above 0.62 skin head
  assert.match(src, /function hairAndHatParts\(b, look, t = 0, dy = 0(, cover = null)?\)/);
  const domeMatch = src.match(/b\.add\("head",\s*"plush",\s*look\.hair,\s*0,\s*y\(1\.145\),\s*-0\.05,\s*([0-9.]+),\s*([0-9.]+),\s*([0-9.]+)\)/);
  assert.ok(domeMatch, "hair base dome uses y(1.145) offset and explicit dimensions");
  assert.ok(Number(domeMatch[1]) >= 0.65 && Number(domeMatch[2]) >= 0.65 && Number(domeMatch[3]) >= 0.65);

  // 2) Inside addCharacter, hairAndHatParts runs under head's stretched compose() BEFORE secondary earLagY compose()
  const addCharStart = src.indexOf("function addCharacter(");
  const addCharBody = src.slice(addCharStart, src.indexOf("// 6) 업무 도구", addCharStart));
  const headPos = addCharBody.indexOf('b.add("head", faceMatFor(look, blinking)');
  const hairCallPos = addCharBody.indexOf("hairAndHatParts(b, look, t, headY - 1.06");
  const earLagPos = addCharBody.indexOf("const earLagY =");
  assert.ok(headPos > 0 && hairCallPos > headPos && earLagPos > hairCallPos,
    "hairAndHatParts must stay on the stretched head transform prior to secondary earLagY compose()");
});
