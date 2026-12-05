import { execFileSync } from "node:child_process";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { isFileServingAllowed, normalizePath, resolveConfig } from "vite";
import { expect, it, vi } from "vitest";
import pkg from "../package.json";

const envFiles = [".env", ".env.local", "demo/fixtures/homeassistant.env"];

it("ignores local env files in Git", () => {
  const matches = execFileSync("git", ["check-ignore", "--no-index", "--verbose", "--", ...envFiles], {
    encoding: "utf8",
  }).trimEnd().split("\n");

  expect(matches.map((match) => match.split("\t")[1])).toEqual(envFiles);
  for (const match of matches) {
    expect(match).toMatch(/^\.gitignore:\d+:[^!]/);
  }
});

it("binds the dev and preview scripts to loopback", () => {
  expect(pkg.scripts.dev).toBe("vite --host 127.0.0.1");
  expect(pkg.scripts.preview).toBe("vite preview --host 127.0.0.1");
});

it("keeps local env files and sync config outside the Vite dev server's served files", async () => {
  const config = await resolveConfig({}, "serve");
  const canServe = (file) => isFileServingAllowed(config, normalizePath(join(config.root, file)));

  expect(canServe("demo/fixtures/local-real.json")).toBe(true);
  for (const file of [
    ...envFiles,
    "demo/fixtures/local-sync-config.json",
    "local-sync-config.json",
    ".npmrc",
    ".yarnrc.yml",
    "example.key",
    ".git/config",
  ]) {
    expect(canServe(file), file).toBe(false);
  }
});

it("exports recorder source metadata with the connection URL omitted", async () => {
  const dir = await mkdtemp(join(tmpdir(), "ha-fixture-"));
  const out = join(dir, "fixture.json");
  const configPath = join(dir, "config.json");
  await writeFile(configPath, "{}\n", "utf8");
  const entity = "sensor.example_power";
  const argv = process.argv;
  try {
    process.argv = [...argv.slice(0, 2), "--config", configPath, "--entity", entity, "--out", out];
    vi.stubEnv("HA_FIXTURE_ENV", undefined);
    vi.stubEnv("HA_URL", "https://ha.example");
    vi.stubEnv("HA_TOKEN", "example");
    vi.stubGlobal("fetch", async () => Response.json([{ entity_id: entity, state: "1" }]));
    vi.stubGlobal("WebSocket", class extends EventTarget {
      constructor() {
        super();
        this.reply({ type: "auth_required" });
      }
      send(data) {
        const { type, id } = JSON.parse(data);
        this.reply(type === "auth" ? { type: "auth_ok" } : { id, success: true, result: {} });
      }
      reply(message) {
        queueMicrotask(() => this.dispatchEvent(new MessageEvent("message", { data: JSON.stringify(message) })));
      }
      close() {}
    });

    const { main } = await import("../scripts/sync-ha-fixture.mjs");
    await main();
    const fixture = JSON.parse(await readFile(out, "utf8"));
    expect(fixture.source.kind).toBe("home_assistant_recorder_statistics");
    expect(fixture.source).not.toHaveProperty("url");
  } finally {
    process.argv = argv;
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
    await rm(dir, { recursive: true, force: true });
  }
});
