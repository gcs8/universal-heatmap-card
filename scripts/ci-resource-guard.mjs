#!/usr/bin/env node

import { existsSync, readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { basename, dirname, join } from "node:path";

import { parse as parseShell, walk } from "sh-syntax/sync";
import { parse as parseYaml } from "yaml";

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

function literalWord(parts, quoted = false) {
  let value = "";
  for (const part of parts) {
    if (part.type === "Lit") {
      value += part.value.replace(quoted ? /\\(["$`\\])/g : /\\(.)/gs, "$1");
    } else if (part.type === "SglQuoted" && !part.dollar) {
      value += part.value;
    } else if (part.type === "DblQuoted") {
      const inner = literalWord(part.parts ?? [], true);
      if (inner === undefined) return undefined;
      value += inner;
    } else {
      return undefined;
    }
  }
  return value;
}

// npm accepts config options before or after the subcommand. These options consume a value.
const npmValueOptions = new Set(`
  --_auth --access --also --audit-level --auth-type --before --ca --cache --cache-max --cache-min
  --cafile --call --cert --cidr --cpu --depth --diff --diff-dst-prefix --diff-src-prefix --diff-unified
  --editor --enjoy-by --expect-result-count --fetch-retries --fetch-retry-factor --fetch-retry-maxtimeout
  --fetch-retry-mintimeout --fetch-timeout --git --globalconfig --heading --https-proxy --include
  --init-author-email --init-author-name --init-author-url --init-license --init-module --init-version
  --install-strategy --key --libc --local-address --location --lockfile-version --loglevel --logs-dir
  --logs-max --maxsockets --message --node-options --noproxy --omit --only --os --otp --package
  --pack-destination --prefix --preid --provenance-file --proxy --reg --registry --replace-registry-host
  --save-prefix --sbom-format --sbom-type --scope --script-shell --searchexclude --searchlimit
  --searchopts --searchstaleness --shell --tag --tag-version-prefix --umask --user-agent --userconfig
  --viewer --which --workspace -c -C -L -m -w
`.trim().split(/\s+/));

function checkPackageCommand(args, report) {
  const [executable, ...words] = args.map((word) => literalWord(word.parts));
  const command = basename(executable ?? "");
  if (command === "npx") {
    report("use project scripts for package commands.");
  }
  if (command !== "npm") return;

  const delimiter = words.indexOf("--");
  const options = delimiter < 0 ? words : words.slice(0, delimiter);
  const positional = [];
  let ignoreScripts = false;
  for (let i = 0; i < options.length; i++) {
    const word = options[i];
    if (word === "--ignore-scripts" || word === "--ignore-scripts=true") {
      ignoreScripts = true;
      if (word === "--ignore-scripts" && ["true", "false"].includes(options[i + 1])) {
        ignoreScripts = options[++i] === "true";
      }
    } else if (/^--(?:no-)?ignore-scripts(?:=|$)/.test(word)) {
      ignoreScripts = false;
    } else if (npmValueOptions.has(word)) {
      if (!options[i + 1]?.startsWith("-")) i++;
    } else if (word?.startsWith("-") && !word.includes("=") && ["true", "false"].includes(options[i + 1])) {
      i++;
    } else if (!word?.startsWith("-")) {
      positional.push(word);
    }
  }
  if (delimiter >= 0) positional.push(...words.slice(delimiter + 1));
  const [subcommand, script] = positional;
  if (["install", "i", "add"].includes(subcommand)) {
    report("use npm ci --ignore-scripts for dependency installs.");
  }
  if (subcommand === "ci" && !ignoreScripts) {
    report("npm ci must include an effective --ignore-scripts flag.");
  }
  if (["run", "run-script"].includes(subcommand) && /^perf(?::stress)?$/.test(script)) {
    report("performance harnesses run manually.");
  }
}

function checkRun(script, report) {
  // Actions resolves workflow expressions before passing the script to the shell.
  if (typeof script !== "string") {
    report("run must contain a shell script.");
    return;
  }
  const shell = script.replace(/\$\{\{(?:'(?:''|[^'])*'|[^'}]|}(?!}))*}}/g, "WORKFLOW_EXPRESSION");
  let tree;
  try {
    tree = parseShell(shell);
  } catch {
    report("run must contain a parseable shell command.");
    return;
  }
  walk(tree, (node) => {
    if (node.type === "CallExpr" && node.args) checkPackageCommand(node.args, report);
  });
}

function checkUses(uses, inputs, report) {
  if (typeof uses === "string" && /^(?:\.\/|\.\.\/)/.test(uses)) return;
  if (typeof uses !== "string" || !/^[^@\s#]+@[\da-f]{40}$/i.test(uses)) {
    report("external actions and reusable workflows must use a full commit SHA.");
  }
  if (/^actions\/checkout@/i.test(uses) && ![false, "false"].includes(inputs?.["persist-credentials"])) {
    report("checkout must set persist-credentials to false.");
  }
}

function checkJob(job, report) {
  if (!isMapping(job)) {
    report("job must be a mapping.");
    return;
  }
  if (Object.hasOwn(job, "permissions")) {
    const permissions = job.permissions;
    if (permissions !== "read-all" && !(isMapping(permissions) &&
        Object.values(permissions).every((value) => ["read", "none"].includes(value)))) {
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
    if (!Number.isInteger(limit) || limit < 1) report("matrix strategy must set a positive integer max-parallel.");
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
    if (Object.hasOwn(step, "run")) checkRun(step.run, stepReport);
  }
}

export function validateWorkflowText(file, text) {
  const errors = [];
  let workflow;
  try {
    workflow = parseYaml(text);
  } catch {
    return [`${file}: workflow must be valid YAML with unique mapping keys.`];
  }
  if (!isMapping(workflow) || !isMapping(workflow.jobs)) return [`${file}: workflow must define a jobs mapping.`];

  const on = workflow.on;
  const events = isMapping(on) ? Object.keys(on) : [].concat(on);
  for (const event of ["pull_request_target", "schedule"]) {
    if (events.includes(event)) errors.push(`${file}: ${event} is outside the project CI trigger policy.`);
  }
  const permissions = workflow.permissions;
  if (!isMapping(permissions) || Object.keys(permissions).length !== 1 || permissions.contents !== "read") {
    errors.push(`${file}: top-level permissions must grant only contents: read.`);
  }
  for (const [name, job] of Object.entries(workflow.jobs)) {
    checkJob(job, (message) => errors.push(`${file}: job ${name}: ${message}`));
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
