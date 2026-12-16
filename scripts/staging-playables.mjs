// 테스트 서버 전용: 유튜브 플레이어블 묶음을 만들어 정적 파일 폴더의 yt-test/ 에 넣는다 (.github/workflows/deploy-staging.yml).
// 운영 배포(deploy.yml)는 이 단계를 부르지 않고, 워커도 테스트 서버 주소가 아니면 /yt-test/ 를 404 로 돌려보낸다.
import { cpSync, readFileSync, rmSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "./build-playables.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const wranglerFile = join(root, "dist", "server", "wrangler.json");
const assetsDir = resolve(dirname(wranglerFile), JSON.parse(readFileSync(wranglerFile, "utf8")).assets.directory);
const r = build();
const target = join(assetsDir, "yt-test");
rmSync(target, { recursive: true, force: true });
cpSync(r.out, target, { recursive: true });
console.log(`테스트 서버 /yt-test/ 에 묶음 넣음 (파일 ${r.files}개, 영어 ${r.en.done}곳)`);
