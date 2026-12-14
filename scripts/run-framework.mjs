import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { readExecutionProfile } from "./execution-profile.mjs";

const [command, ...args] = process.argv.slice(2);
if (!["dev", "build"].includes(command)) throw new Error("Expected dev or build.");
const managedLinux = readExecutionProfile() === "managed-linux";

// 배포 빌드(GitHub Actions 와 Cloudflare 자동 빌드 둘 다)는 빌드 직전에 version.json 을 새로 쓴다.
// Cloudflare 자동 빌드가 GitHub 배포 뒤에 한 번 더 배포하면서 저장소의 12-08 version.json 을 올려
// 게임 파일 주소가 6일간 안 바뀌었고, 옛 파일이 섞여 로딩 화면이 0%에 멈췄다(12-14).
if (command === "build" && (process.env.CI || process.env.WORKERS_CI)) {
  const wrote = spawnSync(process.execPath, [fileURLToPath(new URL("./write-version.mjs", import.meta.url))], { stdio: "inherit" });
  if (wrote.status !== 0) process.exit(wrote.status ?? 1);
}

if (managedLinux && command === "build") {
  const result = spawnSync("bash", [
    fileURLToPath(new URL("./build-verified.sh", import.meta.url)), ...args,
  ], { stdio: "inherit" });
  if (result.error) throw result.error;
  process.exit(result.status ?? 1);
}

// Import in this process so the preview owner retains its PID and signals.
const cli = new URL(managedLinux
  ? "../node_modules/vite/bin/vite.js"
  : "../node_modules/vinext/dist/cli.js", import.meta.url);
process.argv = [process.execPath, fileURLToPath(cli), command,
  ...(!managedLinux && command === "dev" ? ["--port", "5173"] : []), ...args];
await import(cli.href);
