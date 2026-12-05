import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { validateLockfileInstallScripts, validateWorkflowText } from "../scripts/ci-resource-guard.mjs";

const sha = "a".repeat(40);
const header = "on: push\npermissions: { contents: read }\n";
const runner = "    runs-on: ubuntu-latest\n    timeout-minutes: 10\n";

function checkSteps(steps: string) {
  return validateWorkflowText("ci.yml", header + "jobs:\n  build:\n" + runner + "    steps:\n" + steps);
}

function checkRun(script: string) {
  const block = script.split("\n").map((line) => "          " + line).join("\n");
  return checkSteps("      - run: |\n" + block);
}

describe("workflow resource guard", () => {
  it("accepts the repository CI workflow", () => {
    const text = readFileSync(new URL("../.github/workflows/ci.yml", import.meta.url), "utf8");
    expect(validateWorkflowText("ci.yml", text)).toEqual([]);
  });

  it.each(["      - uses: ", "      - name: Validate\n        uses: "])("checks each action reference", (prefix) => {
    expect(checkSteps(prefix + "hacs/action@main")).toEqual([expect.stringContaining("commit SHA")]);
    expect(checkSteps(prefix + "hacs/action@" + sha)).toEqual([]);
  });

  it("checks remote reusable workflows and accepts local references", () => {
    const workflow = header + "jobs:\n  reuse:\n    uses: ";
    const remote = "example/project/.github/workflows/check.yml@";
    expect(validateWorkflowText("ci.yml", workflow + remote + "main")).toEqual([expect.stringContaining("commit SHA")]);
    expect(validateWorkflowText("ci.yml", workflow + remote + sha)).toEqual([]);
    expect(validateWorkflowText("ci.yml", workflow + "./.github/workflows/check.yml")).toEqual([]);
    expect(checkSteps("      - uses: ../local")).toEqual([]);
  });

  it("preserves quoted hashes and ignores YAML comments", () => {
    expect(checkSteps('      - name: "Build #1" # uses: hacs/action@main\n        run: "echo \'npm i #1\'"')).toEqual([]);
    expect(checkSteps('      - name: "Build #1"\n        uses: "hacs/action@' + sha + '#1"')).toHaveLength(1);
  });

  it.each(["npm install", "npm i", "npm add lit", "npx vite", "npm --silent i", "npm run perf:stress"])(
    "requires CI package commands to follow the install and resource policy (%s)", (script) => {
      expect(checkRun(script)).toHaveLength(1);
    },
  );

  it.each([
    "npm ci # --ignore-scripts", "npm ci && echo --ignore-scripts", "npm ci || echo --ignore-scripts",
    "npm ci; echo --ignore-scripts", "npm ci\necho --ignore-scripts", "npm ci | echo --ignore-scripts",
    "npm --prefix . ci", "npm ci '--ignore-scripts #1'", "npm ci -- --ignore-scripts",
    "npm ci --ignore-scripts=false", "npm ci --ignore-scripts --no-ignore-scripts",
  ])("requires an effective ignore-scripts flag on each npm ci command (%s)", (script) => {
    expect(checkRun(script)).toEqual([expect.stringContaining("--ignore-scripts")]);
  });

  it("reads plain, quoted, continued and folded commands", () => {
    expect(checkSteps("      - run: npm ci # --ignore-scripts")).toHaveLength(1);
    expect(checkSteps("      - run: \"echo '#1' && npm ci\"")).toHaveLength(1);
    expect(checkRun("npm ci \\\n  --ignore-scripts\nnpm test")).toEqual([]);
    expect(checkRun("npm --ignore-scripts ci && npm ci '--ignore-scripts'")).toEqual([]);
    expect(checkSteps("      - run: >-\n          npm ci\n          --ignore-scripts")).toEqual([]);
  });

  it("distinguishes npm options, script arguments and workflow expressions", () => {
    expect(checkRun("npm --prefix test ci")).toHaveLength(1);
    expect(checkRun("npm -- ci --ignore-scripts")).toHaveLength(1);
    expect(checkRun("npm --no-audit --prefix test ci --ignore-scripts")).toEqual([]);
    expect(checkRun("npm run build -- install\nnpm view ci\necho \"${{ matrix.node }}\"")).toEqual([]);
  });

  it("reports invalid workflow and step structure", () => {
    expect(validateWorkflowText("ci.yml", header + "jobs: [")).toHaveLength(1);
    expect(checkSteps("      -")).toHaveLength(1);
    expect(checkSteps("      - run: {}")).toHaveLength(1);
  });

  it.each(["schedule", "pull_request_target"])("checks %s in each event notation", (event) => {
    for (const on of [event, "[push, " + event + "]", "\n    push:\n    " + event + ":"]) {
      expect(validateWorkflowText("ci.yml", header.replace("on: push", "on: " + on) + "jobs: {}")).toEqual([
        expect.stringContaining(event),
      ]);
    }
  });

  it("requires exactly contents read at workflow level", () => {
    for (const permissions of ["{contents: read, issues: write}", "{contents: read, issues: read}", "read-all", "{}"]) {
      expect(validateWorkflowText("ci.yml", header.replace("{ contents: read }", permissions) + "jobs: {}")).toHaveLength(1);
    }
  });

  it.each(["write-all", "{issues: write}", "{contents: read, checks: write}"])("checks each job's permissions", (permissions) => {
    const workflow = header + "jobs:\n  build:\n" + runner + "    permissions: " + permissions;
    expect(validateWorkflowText("ci.yml", workflow)).toEqual([expect.stringContaining("permissions")]);
  });

  it("accepts read-only job permissions", () => {
    expect(validateWorkflowText("ci.yml", header + "jobs:\n  build:\n" + runner + "    permissions: {}")).toEqual([]);
  });

  it.each(["", "    timeout-minutes: 31\n", "    timeout-minutes: 0\n"])("bounds the timeout of each runner job", (timeout) => {
    const jobs = "jobs:\n  build:\n" + runner + "    steps:\n      - timeout-minutes: 5\n        run: npm test\n" +
      "  check:\n    runs-on: ubuntu-latest\n" + timeout;
    expect(validateWorkflowText("ci.yml", header + jobs)).toEqual([expect.stringContaining("check")]);
  });

  it("requires a positive max-parallel in each matrix strategy", () => {
    const matrix = runner + "    strategy:\n      matrix: { node: [22] }\n";
    const jobs = "jobs:\n  build:\n" + matrix + "      max-parallel: 1\n  check:\n" + matrix;
    for (const limit of ["", "      max-parallel: 0"]) {
      expect(validateWorkflowText("ci.yml", header + jobs + limit)).toEqual([expect.stringContaining("check")]);
    }
    expect(validateWorkflowText("ci.yml", header + jobs + "      max-parallel: 2")).toEqual([]);
  });

  it("requires every checkout to disable credential persistence", () => {
    const checkout = "      - uses: actions/checkout@" + sha + "\n";
    const configured = checkout + "        with: {persist-credentials: false}\n";
    for (const setting of ["", "        with: {persist-credentials: true}"]) {
      expect(checkSteps(configured + checkout + setting)).toEqual([expect.stringContaining("persist-credentials")]);
    }
    expect(checkSteps(configured + configured)).toEqual([]);
  });
});

describe("lockfile install scripts", () => {
  const entry = { hasInstallScript: true, optional: true, os: ["darwin"] };
  it("accepts the optional Darwin fsevents package", () => {
    expect(validateLockfileInstallScripts({ packages: { "node_modules/fsevents": entry } })).toEqual([]);
  });

  it("checks package identity, optional status and platform together", () => {
    for (const [path, pkg] of [
      ["node_modules/other", entry], ["node_modules/fsevents", { ...entry, optional: false }],
      ["node_modules/fsevents", { ...entry, os: ["darwin", "linux"] }],
    ] as const) {
      expect(validateLockfileInstallScripts({ packages: { [path]: pkg } })).toHaveLength(1);
    }
  });
});
