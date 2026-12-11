// 매장 바깥 조명 (12-11 노션 「계절별 배경 변화」, 사용자 결정: 실외만)
import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const src = await readFile(new URL("../public/tycoon-renderer.js", import.meta.url), "utf8");
const R = await import("../public/tycoon-renderer.js");

test("바깥 빛 표: 시간대 5개 · 계절 4개 · 날씨 3개, 순흑·과한 안개 없음", () => {
  assert.deepEqual(Object.keys(R.OUTDOOR_LIGHT), ["morning", "day", "dusk", "night", "latenight"]);
  assert.deepEqual(Object.keys(R.SEASON_LIGHT), ["spring", "summer", "autumn", "winter"]);
  assert.deepEqual(Object.keys(R.WEATHER_LIGHT).sort(), ["hot_day", "rainy_day", "snowy_day"]);
  for (const phase of ["day", "dusk", "night"]) for (const hour of [3, 8, 13, 17, 21]) for (const season of Object.keys(R.SEASON_LIGHT)) {
    for (const weather of ["", "sunny_day", ...Object.keys(R.WEATHER_LIGHT)]) {
      const o = R.outdoorLight({ phase, hour, season, weather });
      for (const v of o.tint) assert.ok(v > 0.75 && v < 1.12, `${phase}/${hour}/${season}/${weather} tint ${v}`);
      assert.ok(o.haze[3] >= 0 && o.haze[3] <= 0.5);
    }
  }
});

test("아침은 안개가 낮보다 짙고, 비 오는 날은 바깥이 흐려진다", () => {
  const day = R.outdoorLight({ phase: "day", hour: 13, season: "spring" });
  const morning = R.outdoorLight({ phase: "day", hour: 8, season: "spring" });
  const rain = R.outdoorLight({ phase: "day", hour: 13, season: "spring", weather: "rainy_day" });
  assert.ok(morning.haze[3] > day.haze[3]);
  assert.ok(rain.haze[3] > day.haze[3]);
  assert.ok(rain.tint.every((v, i) => v < day.tint[i]), "비 = 어둡고 차분하게");
  const winter = R.outdoorLight({ phase: "day", hour: 13, season: "winter" });
  const autumn = R.outdoorLight({ phase: "day", hour: 13, season: "autumn" });
  assert.ok(winter.tint[2] > winter.tint[0] && autumn.tint[0] > autumn.tint[2], "겨울 차갑게, 가을 따뜻하게");
  const nightW = R.outdoorLight({ phase: "night", hour: 21, season: "winter" });
  assert.ok(Math.abs(nightW.tint[2] - nightW.tint[0]) < Math.abs(winter.tint[2] - winter.tint[0]), "밤엔 계절 색이 옅다");
});

test("셰이더: 바깥 빛·안개는 매장 밖에서만, 가게 앞 길은 또렷하게", () => {
  assert.match(src, /uniform vec3 uOutTint;/);
  assert.match(src, /color \*= mix\(vec3\(1\.0\), uOutTint, ofade\);/);
  assert.match(src, /uOutHaze\.a \* smoothstep\(4\.0, 28\.0, od\)/);
  assert.match(src, /outdoorLight\(\{ phase, hour, season, weather \}, outTarget\)/, "목표값 객체 재사용 (프레임당 alloc 0)");
});

test("밤에만 가로등 아래 빛 웅덩이, 번개·반딧불이 없음", () => {
  assert.match(src, /if \(night\) b\.add\("disc", "lampPool"/);
  assert.doesNotMatch(src, /번개 효과|lightning|firefl/i);
});
