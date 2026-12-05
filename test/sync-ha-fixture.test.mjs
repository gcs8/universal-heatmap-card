import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  callWebSocket, fetchAllStates, parseArgs, readEnvFile, readJsonConfig, toWebSocketUrl,
} from "../scripts/sync-ha-fixture.mjs";

describe("fixture sync options", () => {
  let dir;
  beforeEach(async () => { dir = await mkdtemp(join(tmpdir(), "heatmap-fixture-")); });
  afterEach(async () => { await rm(dir, { recursive: true, force: true }); });

  it("reads exported and quoted environment values with comments", async () => {
    const file = join(dir, "fixture.env");
    await writeFile(file, [
      "# whole line", "export A=plain # tail", "B='a # b' # tail", 'C=" x=y # z "',
    ].join("\r\n"));
    expect(await readEnvFile(file)).toEqual({ A: "plain", B: "a # b", C: " x=y # z " });
  });

  it("distinguishes optional default config from an explicitly missing file", async () => {
    const missing = join(dir, "missing.json");
    await expect(readJsonConfig(missing, { optional: true })).resolves.toEqual({});
    await expect(readJsonConfig(missing)).rejects.toMatchObject({ code: "ENOENT" });
  });

  it.each(["null", "[]", '"text"', "17"])("requires a config object for %s", async (input) => {
    const file = join(dir, "fixture.json");
    await writeFile(file, input);
    await expect(readJsonConfig(file)).rejects.toThrow(/config.*object/i);
  });

  it.each(["--config", "--env", "--days", "--out", "--entity", "--metric-type",
    "--sample-max-types", "--sample-per-type", "--sample-seed"])("requires a value for %s", (flag) => {
    for (const args of [[flag], [flag, "--sample"], [flag, "-h"], [flag + "="], [flag + "=--sample"]]) {
      expect(() => parseArgs(args)).toThrow(flag + " requires a value");
    }
  });

  it.each(["0", "oops", "1.5", "Infinity"])("rejects invalid days %s", (value) => {
    expect(() => parseArgs(["--days", value])).toThrow(/days.*positive integer/i);
  });

  it("accepts both flag syntaxes and repeated options", () => {
    expect(parseArgs(["--days=3", "--entity", "sensor.a", "--entity=sensor.b", "--sample-seed=a=b",
      "--sample", "--no-sample", "--metric-type=power"])).toEqual({
      days: 3, entities: ["sensor.a", "sensor.b"], metric_types: ["power"], sample_seed: "a=b", sample: false,
    });
  });
});

describe("fixture sync transport", () => {
  const base = "https://ha.example/some/path?ignored";
  const credential = "sample credential";
  afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); });

  it("loads states at the API root with a bounded request", async () => {
    const timeout = vi.spyOn(AbortSignal, "timeout");
    const fetch = vi.fn(async () => Response.json([]));
    vi.stubGlobal("fetch", fetch);
    await expect(fetchAllStates(base, credential)).resolves.toEqual([]);
    expect(timeout).toHaveBeenCalledWith(30_000);
    expect(fetch).toHaveBeenCalledWith(new URL("https://ha.example/api/states"), {
      headers: { Authorization: "Bearer " + credential }, signal: timeout.mock.results[0].value,
    });
  });

  it("constructs WS endpoints from supported HTTP origins", () => {
    expect(String(toWebSocketUrl(base))).toBe("wss://ha.example/api/websocket");
    expect(String(toWebSocketUrl("http://ha.example:8123/"))).toBe("ws://ha.example:8123/api/websocket");
    expect(() => toWebSocketUrl("ftp://ha.example")).toThrow(/https?/i);
  });

  function mockSocket() {
    const sockets = [];
    class MockSocket extends EventTarget {
      send = vi.fn();
      close = vi.fn();
      constructor() { super(); sockets.push(this); }
      message(data) { this.dispatchEvent(new MessageEvent("message", { data })); }
    }
    vi.stubGlobal("WebSocket", MockSocket);
    return sockets;
  }

  it("rejects authentication failure immediately and omits server-supplied credential text", async () => {
    const sockets = mockSocket();
    const pending = callWebSocket(base, credential, { type: "example" });
    const ws = sockets[0];
    ws.message(JSON.stringify({ type: "auth_required" }));
    await Promise.resolve();
    expect(JSON.parse(ws.send.mock.calls[0][0])).toEqual({ type: "auth", access_token: credential });
    ws.message(JSON.stringify({ type: "auth_invalid", message: credential }));
    await expect(pending).rejects.toThrow(/^Home Assistant WebSocket authentication failed$/);
    expect(ws.close).toHaveBeenCalledOnce();
  });

  it.each(["greeting", "authentication", "result"])("rejects a socket closed during %s", async (stage) => {
    const sockets = mockSocket();
    const pending = callWebSocket(base, credential, { type: "example" });
    const ws = sockets[0];
    if (stage !== "greeting") {
      ws.message('{"type":"auth_required"}');
      await Promise.resolve();
    }
    if (stage === "result") {
      ws.message('{"type":"auth_ok"}');
      await Promise.resolve();
    }
    ws.dispatchEvent(new Event("close"));
    await expect(pending).rejects.toThrow(/WebSocket closed/i);
    expect(ws.close).toHaveBeenCalledOnce();
  });

  it("rejects a malformed frame without logging frame contents", async () => {
    const sockets = mockSocket();
    const pending = callWebSocket(base, credential, { type: "example" });
    sockets[0].message(credential);
    await expect(pending).rejects.toThrow(/^Invalid Home Assistant WebSocket message$/);
    expect(sockets[0].close).toHaveBeenCalledOnce();
  });

  it("waits for the requested result after authentication", async () => {
    const sockets = mockSocket();
    const pending = callWebSocket(base, credential, { type: "example" });
    const ws = sockets[0];
    ws.message('{"type":"auth_required"}');
    await Promise.resolve();
    ws.message('{"type":"auth_ok"}');
    await Promise.resolve();
    const command = JSON.parse(ws.send.mock.calls[1][0]);
    expect(command.type).toBe("example");
    ws.message(JSON.stringify({ id: command.id + 1, success: true, result: 3 }));
    ws.message(JSON.stringify({ id: command.id, success: true, result: 8 }));
    await expect(pending).resolves.toBe(8);
    expect(ws.close).toHaveBeenCalledOnce();
  });
});
