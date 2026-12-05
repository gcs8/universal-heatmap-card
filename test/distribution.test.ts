import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { version } from "../package.json";

const root = new URL("../", import.meta.url);
const bundle = new URL("dist/universal-heatmap-card.js", root);
const svg = readFileSync(new URL("docs/images/demo-heatmap.svg", root), "utf8");

describe("HACS distribution", () => {
  it("uses the bare bundle filename", () => {
    const hacs = JSON.parse(readFileSync(new URL("hacs.json", root), "utf8"));
    expect(hacs.filename).toBe("universal-heatmap-card.js");
  });

  it("retains license banners and omits debug regions", () => {
    const source = readFileSync(bundle, "utf8");
    expect(source).toContain("@license");
    expect(source.includes("//#region")).toBe(false);
  });

  it("registers the built card and reports the package version", () => {
    const output = execFileSync(process.execPath, ["--input-type=module", "-e", `
      import assert from "node:assert/strict";
      globalThis.window = {};
      globalThis.HTMLElement = class {};
      globalThis.document = { createTreeWalker: () => ({}) };
      const elements = new Map();
      globalThis.customElements = { get: elements.get.bind(elements), define: elements.set.bind(elements) };

      await import(process.argv[1]);
      assert.equal(typeof elements.get("universal-heatmap-card"), "function");
      assert.equal(typeof elements.get("universal-heatmap-card-editor"), "function");
      assert.equal(window.customCards[0].type, "universal-heatmap-card");
    `, bundle.href], { encoding: "utf8" });
    expect(output.trim()).toBe(`Universal Heatmap Card ${version}`);
  });
});

describe("README preview", () => {
  it("matches the SVG generator output", () => {
    const generator = fileURLToPath(new URL("scripts/generate-demo-svg.mjs", root));
    expect(execFileSync(process.execPath, [generator], { encoding: "utf8" })).toBe(svg);
  });

  it("is static and labels cell temperatures in degrees Fahrenheit", () => {
    expect(/<script\b/i.test(svg)).toBe(false);
    expect(svg.includes("\\u00b0F")).toBe(false);
    const titles = [...svg.matchAll(/<title>([^<]*)<\/title>/g)];
    expect(titles).toHaveLength(7 * 24);
    expect(titles.every(([, title]) => title?.endsWith(" °F"))).toBe(true);
  });
});
