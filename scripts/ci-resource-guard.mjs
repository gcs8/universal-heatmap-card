#!/usr/bin/env node

import { existsSync, readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const root = dirname(dirname(fileURLToPath(import.meta.url)));

function checkHacsBundle(errors) {
  const hacsPath = join(root, "hacs.json");
  if (!existsSync(hacsPath)) {
    errors.push("Missing hacs.json.");
    return;
  }

  let hacs;
  try {
    hacs = JSON.parse(readFileSync(hacsPath, "utf8"));
  } catch (error) {
    errors.push(`hacs.json is not valid JSON: ${error instanceof Error ? error.message : "unknown error"}`);
    return;
  }

  if (!hacs.name) {
    errors.push("hacs.json must define name.");
  }

  const filename = typeof hacs.filename === "string" ? hacs.filename : "";
  if (!filename.endsWith(".js")) {
    errors.push("hacs.json filename must point to a JavaScript dashboard plugin.");
    return;
  }

  const distBundle = join(root, "dist", filename);
  const rootBundle = join(root, filename);
  if (!existsSync(distBundle) && !existsSync(rootBundle)) {
    errors.push(`HACS plugin bundle '${filename}' must exist in dist/ or the repository root.`);
  }
}

const isMapping = (value) => value !== null && typeof value === "object" && !Array.isArray(value);

// Only the workflow's single-line scalars and flat flow collections are supported.
const mappingEntry = /^("(?:\\.|[^"\\])*"|'(?:''|[^'])*'|[\w.-]+|<<):(?:[ \t]+|$)(.*)$/;

function scalar(text) {
  if (/^['"]/.test(text)) {
    if (text.startsWith('"')) return JSON.parse(text);
    if (!/^'(?:[^']|'')*'$/.test(text)) throw Error("unsupported single-quoted scalar");
    return text.slice(1, -1).replaceAll("''", "'");
  }
  if (/^[&*!]/.test(text)) throw Error("YAML anchor, alias and tag syntax is unsupported");
  if (/^[\[\]{},|>@\x60%?#]/.test(text) || /:(?:\s|$)/.test(text)) throw Error("unsupported YAML scalar");
  if (text === "false" || text === "true") return text === "true";
  if (/^(?:0|[1-9]\d*)$/.test(text)) return Number(text);
  return text;
}

function put(mapping, rawKey, value) {
  const key = scalar(rawKey);
  if (key === "<<") throw Error("YAML merge keys are unsupported");
  if (typeof key !== "string" || !/^[\w.-]+$/.test(key)) throw Error("unsupported YAML key");
  if (Object.hasOwn(mapping, key)) throw Error("duplicate YAML key " + key);
  mapping[key] = value;
}

// Consume a complete quoted token before looking for a comment or flow delimiter.
const yamlToken = /"(?:\\.|[^"\\])*"|'(?:''|[^'])*'|./gy;
const disallowedControlOrUnicodeSpace =
  /[\x00-\x08\x0b\x0c\x0e-\x1f\x7f-\x9f\u00a0\u1680\u2000-\u200a\u2028\u2029\u202f\u205f\u3000\ufeff]/;
const trimAscii = (value) => value.replace(/^[ \t]+|[ \t]+$/g, "");
const trimAsciiEnd = (value) => value.replace(/[ \t]+$/g, "");

function splitYaml(text, flow = false) {
  const parts = [];
  let start = 0;
  for (const match of text.matchAll(yamlToken)) {
    const token = match[0];
    if (
      token === "#" &&
      (match.index === 0 || text[match.index - 1] === " " || text[match.index - 1] === "\t")
    ) {
      return [...parts, trimAsciiEnd(text.slice(start, match.index))];
    }
    if (flow && /^[\[\]{}]$/.test(token)) throw Error("nested flow collections are unsupported");
    if (flow && token === ",") {
      parts.push(trimAscii(text.slice(start, match.index)));
      start = match.index + 1;
    }
  }
  return [...parts, trimAscii(text.slice(start))];
}

function inlineValue(text) {
  if (!text.startsWith("[") && !text.startsWith("{")) return scalar(text);
  const sequence = text.startsWith("[");
  if (!text.endsWith(sequence ? "]" : "}")) throw Error("unterminated flow collection");
  const items = text.slice(1, -1).trim();
  const result = sequence ? [] : Object.create(null);
  for (const item of items ? splitYaml(items, true) : []) {
    if (!item) throw Error("expected a flow item");
    if (sequence) result.push(scalar(item));
    else {
      const entry = mappingEntry.exec(item);
      if (!entry || !entry[2]) throw Error("expected a simple flow mapping entry");
      put(result, entry[1], scalar(entry[2]));
    }
  }
  return result;
}

function parseYaml(text) {
  if (disallowedControlOrUnicodeSpace.test(text)) {
    throw Error("workflow contains disallowed control or non-ASCII whitespace characters");
  }
  const lines = text.replace(/\r\n?/g, "\n").split("\n");
  let pos = 0;
  const indentation = (line) => line.length - line.trimStart().length;
  const isItem = (line) => /^-(?: +|$)/.test(line);

  function peek() {
    while (pos < lines.length && /^ *(?:#.*)?$/.test(lines[pos])) pos++;
    if (pos === lines.length) return null;
    if (/^ *[^\S ]/.test(lines[pos])) throw Error("indentation must use spaces");
    return { indent: indentation(lines[pos]), text: splitYaml(lines[pos].trimStart())[0] };
  }

  function blockScalar(indent, style) {
    const body = [];
    let base;
    while (pos < lines.length) {
      const line = lines[pos];
      if (line.trim()) {
        const spaces = line.match(/^ */)[0].length;
        if (spaces <= indent) break;
        base ??= spaces;
        if (spaces < base) throw Error("invalid block scalar indentation");
      }
      body.push(line);
      pos++;
    }
    let value = body.map((line) => line.slice(base ?? 0) + "\n").join("");
    if (style[0] === ">") {
      // Fold between ordinary text lines. Indented text keeps its line breaks.
      value = value.replace(/^([^ \t\n][^\n]*)(\n+)(?=[^\s])/gm, (_, line, breaks) =>
        line + (breaks.length === 1 ? " " : breaks.slice(1)));
    }
    return value.replace(/\n+$/, style.endsWith("-") ? "" : "\n");
  }

  function block(indent) {
    const sequence = isItem(peek().text);
    const result = sequence ? [] : Object.create(null);
    let line;
    while ((line = peek()) && line.indent >= indent) {
      if (line.indent !== indent) throw Error("unexpected indentation");
      if (isItem(line.text) !== sequence) break;
      if (sequence && line.text.length > 1) {
        // Treat a compact sequence entry exactly like its indented child.
        const offset = line.text.match(/^- +/)[0].length;
        lines[pos] = " ".repeat(indent + offset) + lines[pos].slice(indent + offset);
        const child = peek();
        if (mappingEntry.test(child.text) || isItem(child.text)) {
          result.push(block(child.indent));
          continue;
        }
        pos++;
        result.push(/^[|>]-?$/.test(child.text) ? blockScalar(indent, child.text) : inlineValue(child.text));
        continue;
      }
      const entry = sequence ? null : mappingEntry.exec(line.text);
      if (!sequence && !entry) throw Error("expected a simple YAML mapping key");
      pos++;
      const raw = entry?.[2] ?? "";
      let value = null;
      if (/^[|>]-?$/.test(raw)) value = blockScalar(indent, raw);
      else if (raw) value = inlineValue(raw);
      else {
        const child = peek();
        if (child && (child.indent > indent || (!sequence && child.indent === indent && isItem(child.text)))) {
          value = block(child.indent);
        }
      }
      if (sequence) result.push(value);
      else put(result, entry[1], value);
    }
    return result;
  }

  try {
    const first = peek();
    if (!first) throw Error("empty workflow");
    const workflow = block(first.indent);
    if (peek()) throw Error("unexpected trailing workflow content");
    return workflow;
  } catch (error) {
    throw Error("line " + Math.min(pos + 1, lines.length) + ": " + error.message);
  }
}

// Read literal shell words, keeping separators and comments inside quotes as data.
function* shellCommands(script) {
  let words = [];
  let word = "";
  let started = false;
  let quote = "";
  function endWord() {
    if (started) words.push(word);
    started = false;
    word = "";
  }
  for (let i = 0; i < script.length; i++) {
    const c = script[i];
    if (c === "\\" && quote !== "'") {
      const next = script[++i];
      if (next === undefined) throw Error("incomplete shell escape");
      if (next === "\n") continue;
      if (quote && !/["\\$\x60]/.test(next)) word += "\\";
      word += next;
    } else if (c === quote) {
      quote = "";
    } else if (!quote && (c === "'" || c === '"')) {
      quote = c;
    } else if (!quote && c === "#" && !started) {
      while (i + 1 < script.length && script[i + 1] !== "\n") i++;
      continue;
    } else if (!quote && /[ \t\n;|&]/.test(c)) {
      endWord();
      if (c === " " || c === "\t") continue;
      if (c === "&" && script[i + 1] !== "&") throw Error("unsupported shell operator");
      if ((c === "&" || c === "|") && script[i + 1] === c) i++;
      if (words.length) yield words;
      words = [];
      continue;
    } else {
      if (quote !== "'" && /[$\x60]/.test(c)) throw Error("run must use literal shell words");
      if (!quote && /[(){}<>*?\[\]~]/.test(c)) throw Error("unsupported shell syntax");
      word += c;
    }
    started = true;
  }
  if (quote) throw Error("unterminated shell quote");
  endWord();
  if (words.length) yield words;
}

const installFlags = new Set(["--ignore-scripts", "--no-audit", "--no-fund", "--offline"]);
const projectScripts = new Set(["build", "build:bundle", "ci:guard", "typecheck"]);

function allowedPackageCommand(words) {
  const [command, subcommand, ...args] = words;
  if (/^TZ=[A-Za-z0-9_+-]+(?:\/[A-Za-z0-9_+-]+)*$/.test(command)) {
    return subcommand === "npm" && args.length === 1 && args[0] === "test";
  }
  if (command !== "npm") return false;
  if (subcommand === "ci") return args.includes("--ignore-scripts") && args.every((flag) => installFlags.has(flag));
  if (subcommand === "test") return !args.length;
  return subcommand === "run" && args.length === 1 && projectScripts.has(args[0]);
}

function checkRun(script, shell, report) {
  if (typeof script !== "string" || !["bash", "sh"].includes(shell)) {
    report("run must contain a standard sh or bash script.");
    return;
  }
  // Actions substitutes expressions even inside shell quotes and comments.
  if (script.includes("${{")) {
    report("run must use literal workflow commands.");
    return;
  }
  try {
    for (const words of shellCommands(script)) {
      if (words.some((word) => /\b(?:npm|npx|pnpm|yarn)\b/.test(word)) && !allowedPackageCommand(words)) {
        report("use an approved CI package command (npm ci --ignore-scripts for installs).");
        return;
      }
    }
  } catch (error) {
    report(error.message);
  }
}

function checkUses(uses, inputs, report) {
  if (typeof uses !== "string" || !/^[\w-]+\/[\w.-]+(?:\/[\w.-]+)*@[\da-f]{40}$/i.test(uses)) {
    report("actions and reusable workflows must use a full commit SHA.");
    return;
  }
  if (/^actions\/checkout(?:\/|@)/i.test(uses) && inputs?.["persist-credentials"] !== false) {
    report("checkout must set persist-credentials to false.");
  }
}

function checkJob(job, workflowShell, report) {
  if (!isMapping(job)) {
    report("job must be a mapping.");
    return;
  }
  if (Object.hasOwn(job, "permissions")) {
    const permissions = job.permissions;
    if (!isMapping(permissions) || Object.values(permissions).some((value) => !["read", "none"].includes(value))) {
      report("job permissions must be read-only.");
    }
  }
  if (Object.hasOwn(job, "uses")) checkUses(job.uses, undefined, report);
  if (Object.hasOwn(job, "runs-on")) {
    const timeout = job["timeout-minutes"];
    if (!Number.isInteger(timeout) || timeout < 1 || timeout > 30) {
      report("timeout-minutes must be an integer from 1 to 30.");
    }
  }
  if (isMapping(job.strategy) && Object.hasOwn(job.strategy, "matrix")) {
    const limit = job.strategy["max-parallel"];
    if (!Number.isSafeInteger(limit) || limit < 1) report("matrix strategy must set a positive integer max-parallel.");
  }
  if (job.steps === undefined) return;
  if (!Array.isArray(job.steps)) {
    report("steps must be a sequence.");
    return;
  }
  for (const [index, step] of job.steps.entries()) {
    const stepReport = (message) => report(`step ${index + 1}: ${message}`);
    if (!isMapping(step)) {
      stepReport("step must be a mapping.");
      continue;
    }
    if (Object.hasOwn(step, "uses")) checkUses(step.uses, step.with, stepReport);
    if (Object.hasOwn(step, "run")) checkRun(step.run, step.shell ?? job.defaults?.run?.shell ?? workflowShell, stepReport);
  }
}

export function validateWorkflowText(file, text) {
  const errors = [];
  let workflow;
  try {
    workflow = parseYaml(text);
  } catch (error) {
    return [`${file}: ${error.message}`];
  }
  if (!isMapping(workflow) || !isMapping(workflow.jobs)) return [`${file}: workflow must define a jobs mapping.`];

  const on = workflow.on;
  const events = isMapping(on) ? Object.keys(on) : [].concat(on);
  if (!events.length || events.some((event) => typeof event !== "string" || !/^[a-z][a-z0-9_]*$/.test(event))) {
    errors.push(`${file}: on must define literal event names.`);
  }
  for (const event of ["pull_request_target", "schedule"]) {
    if (events.includes(event)) errors.push(`${file}: ${event} is outside the project CI trigger policy.`);
  }
  const permissions = workflow.permissions;
  if (!isMapping(permissions) || Object.keys(permissions).length !== 1 || permissions.contents !== "read") {
    errors.push(`${file}: top-level permissions must grant only contents: read.`);
  }
  for (const [name, job] of Object.entries(workflow.jobs)) {
    checkJob(job, workflow.defaults?.run?.shell ?? "bash", (message) => errors.push(`${file}: job ${name}: ${message}`));
  }
  return errors;
}

export function validateLockfileInstallScripts(lockfile) {
  if (!isMapping(lockfile?.packages)) return ["package-lock.json must define a packages mapping."];
  const errors = [];
  for (const [path, pkg] of Object.entries(lockfile.packages)) {
    if (!isMapping(pkg)) {
      errors.push(`package-lock.json: ${path} must be a package mapping.`);
      continue;
    }
    if (!pkg.hasInstallScript) continue;
    if (path === "node_modules/fsevents" && pkg.optional === true &&
        Array.isArray(pkg.os) && pkg.os.length === 1 && pkg.os[0] === "darwin") continue;
    errors.push(`package-lock.json: ${path} must have a reviewed install script exception.`);
  }
  return errors;
}

function main() {
  const errors = [];
  const workflowsDir = join(root, ".github", "workflows");
  if (!existsSync(workflowsDir)) {
    errors.push("Missing .github/workflows directory.");
  } else {
    for (const file of readdirSync(workflowsDir).filter((name) => /\.ya?ml$/.test(name))) {
      errors.push(...validateWorkflowText(file, readFileSync(join(workflowsDir, file), "utf8")));
    }
  }
  const lockfile = JSON.parse(readFileSync(join(root, "package-lock.json"), "utf8"));
  errors.push(...validateLockfileInstallScripts(lockfile));
  checkHacsBundle(errors);
  if (errors.length) {
    for (const error of errors) console.error(`CI guard failed: ${error}`);
    process.exitCode = 1;
  } else {
    console.log("CI resource guard passed.");
  }
}

if (import.meta.filename === process.argv[1]) main();
