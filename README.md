# Skills Validation

Controlled benchmarks comparing Codex and Claude with and without custom security, GDPR and EU AI Act skills. See [the agreed benchmark plan](docs/benchmark-plan.md).

This public repository is being bootstrapped. No defective application or benchmark results have been published. Future examples will be deliberately vulnerable, use synthetic data only and must not be deployed. Answer keys and held-out cases stay outside this repository.

## Setup and validation

Use Node.js 22 or newer and Git. Run `sh scripts/setup-hooks.sh` in each fresh clone (safe to repeat); verify `git config core.hooksPath` returns `.githooks`. Run `npm test` for the shared validation entry point. The hook runs it on the staged snapshot; CI uses the same script. Missing tools, failing tests, zero discovered tests and Node line coverage below 80% block commits. Temporary fixtures stay under the ignored `.artifacts/` directory.

## Bootstrap status

Prepared in this PR: versioned staged-snapshot hook, Node tests with coverage, PR name/title checks, changeset check, and one fail-closed Codex review using trusted base-commit scripts. This first PR needs human review: its workflow cannot review itself from the README-only base.

The next controls PR adds security scanning, the active strict ruleset and release automation. The five intended required checks are listed in `.github/required-checks.json`; they are not yet enforced. Do not call this repository ready for application development until the control work is complete.

Current proposed workflow checks: CI emits `CI Required` on main pushes and PR updates; PR Checks emits `Branch Name` and `PR Title (Conventional Commits)` on opened/edited/synchronize/reopened PRs. Codex PR Review emits `Codex Review` on opened/synchronize/reopened/ready_for_review non-draft PRs, once installed on main. Branch-push validation, security and release controls are pending the second PR.

## Review configuration

Set the repository secret `OPENAI_API_KEY` before using the review after bootstrap. A missing key or provider failure fails the check. Optional `CODEX_REVIEW_MODEL` repository variable overrides `gpt-5.5`. Do not manually rerun paid reviews. Review diffs stay below 120,000 characters; lockfile diffs are omitted with SHA-256 evidence. No evaluation model calls are made by the test suite.

## Changesets and releases

Releasable PRs add `.changeset/<name>.md` with front matter `"skills-validation": patch` (or minor/major), followed by human-readable release notes. Docs-only and pure action-pin updates are exempt under the changeset checker. Release publication is pending; there is no deploy or signing workflow.

## Reference provenance

Template baseline: project-template `ded9fcfb24cbe0bb741c2aed71d9a42bb1ffd0af`. Review/control scripts: Switchboard `05c4af6d3b62058d0da2df1fc14a37e8395f47dd`. Thin hook pattern: Waveform_One `86de63a88e97675c2aab3d36ce2160cd8f73ac06`. Voxa `26d57c26905d55dcfd33fe89179edff024f76c92` was inspected for CI/security patterns. Adaptations use Node 22, remove unrelated application checks and require an 80% Node coverage floor.
