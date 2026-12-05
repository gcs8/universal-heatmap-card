# Security Notes

This project treats npm install-time execution as a supply-chain risk.

## Reporting a Vulnerability

Use [GitHub Security Advisories](https://github.com/gcs8/universal-heatmap-card/security/advisories/new) to report a vulnerability privately. If the reporting form is unavailable, open an issue asking the maintainer to enable private reporting. Keep the details for the private advisory.

## Dependency Install Rules

- Use `npm ci --ignore-scripts` for clean installs.
- Keep `package-lock.json` committed.
- Keep direct dependency versions pinned exactly in `package.json`.
- Do not add dependencies casually; prefer local code for small utilities.
- Review any package that requires `preinstall`, `install`, `postinstall`, or `prepare`.

The repo-level `.npmrc` sets `ignore-scripts=true`, so dependency lifecycle scripts are disabled by default. Explicit `npm run ...` commands still run the project scripts you invoke directly.

## Expected Lifecycle Scripts

The lockfile marks the optional macOS-only (`darwin`) dependency `fsevents` as having an install script. The CI guard checks this exception, and clean installs use `--ignore-scripts` on every platform.

## Safe Bootstrap

```sh
npm ci --ignore-scripts
npm test
npm run build
```

Run `npm audit` as a vulnerability signal, not as proof that the dependency tree is safe from newly compromised packages.

## GitHub Actions

Workflow actions are pinned to full commit SHAs. Refresh those pins deliberately during release maintenance rather than using moving refs such as tags or branch names.

The pinned `hacs/action` revision uses the container image `ghcr.io/hacs/action:main`. The image tag can resolve to a different digest while the action commit stays the same.

Dependabot checks GitHub Actions and npm weekly with a seven-day cooldown for version updates. Treat those PRs as prompts for review, not automatic approval.

## Dependency Update Policy

- Keep Dependabot as the single update bot for now; do not add Renovate unless we need policy features Dependabot cannot cover.
- Merge dependency PRs only after the repo checks pass and the update matches the current runtime/tooling baseline.
- Major `@types/node` updates are intentionally ignored while CI and local scripts target Node 22.
- Major `vitest` updates are intentionally ignored until we do a deliberate test-runner migration pass.
- Prefer small, separate update PRs over broad grouped changes so any failure has an obvious cause.

## Debug Logging

Card debug logs are opt-in through `debug: true` or the documented localStorage flag. They avoid tokens and raw recorder rows, but may include entity IDs, value ranges, bucket counts, and timing data. Do not leave debug enabled when sharing browser console output from a private Home Assistant instance.
