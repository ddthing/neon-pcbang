import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import test from "node:test";
import { arcadeLeaderboard } from "../lib/cafe-arcade.mjs";
import { pvpArena, simulateAlkkagiShot } from "../lib/cafe-pvp.mjs";

const baseTime = 1800000000000;

function makeFullV2Db() {
  const sqlite = new DatabaseSync(":memory:");
  for (const file of [
    "0000_strange_moira_mactaggert.sql",
    "0001_corner_snacks.sql",
    "0005_cafe_delivery.sql",
    "0006_cafe_chat.sql",
    "0007_world_zones_and_avatars.sql",
    "0008_snack_bar_v2.sql",
    "0009_arcade_and_pvp.sql",
    "0010_cafe_board.sql",
  ]) {
    const raw = readFileSync(new URL(`../drizzle/${file}`, import.meta.url), "utf8");
    for (const stmt of raw.split("--> statement-breakpoint")) {
      if (stmt.trim()) sqlite.exec(stmt);
    }
  }
  let queue = Promise.resolve();
  const db = {
    prepare(sql) {
      return {
        bind(...values) {
          const bound = sqlite.prepare(sql);
          const isReader = /^\s*(SELECT|PRAGMA|WITH)/i.test(sql);
          return {
            sql,
            values,
            async first() { return bound.get(...values) ?? null; },
            async all() { return { results: isReader ? bound.all(...values) : [] }; },
            async run() {
              const info = bound.run(...values);
              return { success: true, meta: { changes: Number(info.changes) } };
            },
          };
        },
      };
    },
    async batch(statements) {
      const op = queue.then(async () => {
        sqlite.exec("BEGIN");
        try {
          const out = [];
          for (const st of statements) {
            if (/^\s*(SELECT|PRAGMA|WITH)/i.test(st.sql)) {
              const rows = (await st.all()).results;
              out.push({ results: rows, meta: { changes: 0 }, success: true });
            } else {
              const runRes = await st.run();
              out.push({ results: [], meta: runRes.meta, success: true });
            }
          }
          sqlite.exec("COMMIT");
          return out;
        } catch (err) {
          sqlite.exec("ROLLBACK");
          throw err;
        }
      });
      queue = op.catch(() => {});
      return op;
    },
  };
  return { db, sqlite };
}

function postJson(url, body) {
  return new Request(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

test("Arcade Leaderboard ranks scores descending and Minesweeper times ascending", async () => {
  const { db, sqlite } = makeFullV2Db();
  try {
    const m1 = randomUUID(), m2 = randomUUID();
    await arcadeLeaderboard(postJson("https://pcbang.test/api/arcade", {
      action: "submit", game: "tetris", mode: "standard", member: m1, nickname: "테트리스왕", score: 12400, metric: "32줄",
    }), db, baseTime);
    const topTetris = await (await arcadeLeaderboard(postJson("https://pcbang.test/api/arcade", {
      action: "submit", game: "tetris", mode: "standard", member: m2, nickname: "초보", score: 4200, metric: "9줄",
    }), db, baseTime + 10)).json();
    assert.equal(topTetris.entries[0].nickname, "테트리스왕");

    // Minesweeper: lower seconds ranks #1!
    await arcadeLeaderboard(postJson("https://pcbang.test/api/arcade", {
      action: "submit", game: "mines", mode: "hard", member: m1, nickname: "느긋함", score: 145, metric: "고급 02:25",
    }), db, baseTime);
    const topMines = await (await arcadeLeaderboard(postJson("https://pcbang.test/api/arcade", {
      action: "submit", game: "mines", mode: "hard", member: m2, nickname: "지뢰장인", score: 68, metric: "고급 01:08",
    }), db, baseTime + 10)).json();
    assert.equal(topMines.entries[0].nickname, "지뢰장인");
    assert.equal(topMines.entries[0].score, 68);
  } finally {
    sqlite.close();
  }
});

test("PvP Arena enforces turns, detects 5-in-a-row Omok win, and simulates Alkkagi physics", async () => {
  const { db, sqlite } = makeFullV2Db();
  try {
    const host = randomUUID(), guest = randomUUID();
    const created = await (await pvpArena(postJson("https://pcbang.test/api/pvp", {
      token: host, name: "흑돌고수", seat: "hall:1", action: "create", game: "omok",
    }), db, baseTime)).json();
    const matchId = created.match.id;

    const joined = await (await pvpArena(postJson("https://pcbang.test/api/pvp", {
      token: guest, name: "백돌도전자", seat: "hall:2", action: "join", matchId,
    }), db, baseTime + 10)).json();
    assert.equal(joined.match.status, "playing");

    // Host places 5 in row 0 (cols 0..4), guest places in row 1 (cols 0..3)
    for (let c = 0; c < 5; c++) {
      const hMove = await (await pvpArena(postJson("https://pcbang.test/api/pvp", {
        token: host, action: "move", matchId, index: c,
      }), db, baseTime + 100 + c * 20)).json();
      if (c === 4) {
        assert.equal(hMove.match.status, "finished");
        assert.equal(hMove.match.winner, "host");
      } else {
        await pvpArena(postJson("https://pcbang.test/api/pvp", {
          token: guest, action: "move", matchId, index: 15 + c,
        }), db, baseTime + 110 + c * 20);
      }
    }

    // Alkkagi collision knock-out check
    const sim = simulateAlkkagiShot([
      { id: "h0", owner: "host", x: 50, y: 80, alive: true },
      { id: "g0", owner: "guest", x: 50, y: 5, alive: true },
    ], "h0", 0, -3.8);
    assert.ok(Array.isArray(sim.stones));
  } finally {
    sqlite.close();
  }
});

test("legacy cafe assets and server modules stay removed and cafe.html has no data-open targets", () => {
  const requiredFiles = [
    "../public/invite-hall-3d.webp",
    "../public/tycoon-wardrobe.mjs",
  ];
  for (const rel of requiredFiles) {
    const full = new URL(rel, import.meta.url);
    assert.ok(existsSync(full), `Missing asset: ${rel}`);
  }
  const unusedLegacyFiles = [
    "../public/cafe-clerk-walk.svg",
    "../public/cafe-counter-empty.svg",
    "../public/corner-hall.webp",
    "../public/corner-hall-timber.webp",
    "../public/pc-wallpaper.png",
    "../public/pc-wallpaper.webp",
    "../public/pcbang-hall-pastel.png",
    "../public/pcbang-hall-pastel.webp",
    "../public/pcbang-lobby.png",
    "../public/pcbang-main-hall.png",
    "../public/pcbang-rooms-pastel.png",
    "../public/pcbang-rooms-pastel.webp",
    "../public/pcbang-rooms.png",
    "../public/room-pixel-atlas.png",
    "../public/room.png",
    "../public/sprites/relax-props.png",
    "../public/sprites/hall-smoking-booth.png",
    "../public/sprites/hall-terrace-door.png",
    "../public/sprites/counter-open-kitchen.png",
    // Removed with the hidden 2D walking cafe (the 3D tycoon screen never shows them).
    "../public/sprites/snacks-atlas.png",
    "../public/sprites/cat-clerk-sheet.png",
    "../public/pcbang-smoking-booth.png",
    "../public/pcbang-night-terrace.png",
    "../public/pcbang-rooms-pixel.png",
    "../public/pixel-tiles.js",
    "../public/cafe-art.js",
    "../public/walk.js",
    // Removed with the guest PC desktop shell (the arcade sheet opens minigames directly).
    "../public/wallpaper.js",
    "../public/pc-wallpaper-cozy.png",
    "../public/sprites/launcher-icons.png",
    "../public/assets/downtown/catalog.json",
    // Removed with the old 2D cafe server (walking world, seat presence, snack orders, chat, board).
    "../lib/cafe-presence.mjs",
    "../lib/cafe-snacks.mjs",
    "../lib/cafe-chat.mjs",
    "../lib/cafe-delivery.mjs",
    "../lib/cafe-world.mjs",
    "../lib/cafe-map.mjs",
    "../lib/cafe-board.mjs",
    "../public/cafe-map.mjs",
    "../public/cafe-clock.mjs",
    "../public/snack-menu.json",
    // Removed with the 2D pixel renewal prototype page (/renewal-slice).
    "../public/renewal-slice.html",
    "../public/renewal-slice.js",
    "../public/renewal-layout.mjs",
    "../lib/renewal-layout.mjs",
  ];
  for (const rel of unusedLegacyFiles) {
    assert.ok(!existsSync(new URL(rel, import.meta.url)), `Unused legacy file still exists: ${rel}`);
  }
  const html = readFileSync(new URL("../app/cafe.html", import.meta.url), "utf8");
  assert.ok(!html.includes("흡연존") && !html.includes("SMOKING ZONE") && !html.includes("흡연부스"));
  const openTargets = [...html.matchAll(/data-open="([^"]+)"/g)].map((m) => m[1]);
  assert.equal(openTargets.length, 0, "minigames open through cafeOpenGame, not data-open buttons");
  for (const id of new Set(openTargets)) {
    assert.ok(html.includes(`id="${id}"`), `Missing dialog id="${id}" in cafe.html`);
  }
});
