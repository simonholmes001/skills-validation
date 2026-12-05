# Skills Validation

Controlled benchmarks comparing Codex and Claude with and without custom security, GDPR and EU AI Act skills. See [the benchmark plan](docs/benchmark-plan.md).

This public repository is being bootstrapped. No defective application or benchmark results have been published. Future examples will be deliberately vulnerable, use synthetic data only and must not be deployed. Answer keys and held-out cases stay outside this repository.

## Setup

Use Node.js 22 or newer and Git. Run sh scripts/setup-hooks.sh in each fresh clone (safe to repeat); git config core.hooksPath must return .githooks. Run npm test for local validation. The hook validates the staged snapshot and CI uses the same script. Missing tools, failing tests, zero executed tests and Node line coverage below 80% block commits. New application components cannot be committed until their test/coverage gates are implemented.

Temporary fixtures and tool caches stay in .artifacts/. Go is required to build the pinned secret scanner on first use; run npm run security for local security validation. See [commands, triggers, check names and activation requirements](docs/repository-controls.md).

## Status and delivery

PR #1 installed staged validation, naming checks and one fail-closed Codex review using trusted base-commit scripts. This working branch prepares the remaining security, ruleset and release controls; they are not yet published or active. The intended five required checks are in .github/required-checks.json. Eight visible checks are budgeted, including branch validation and the CodeQL summary. Hosted check count and ruleset enforcement still need verification.

The repository secret OPENAI_API_KEY is configured. REPO_ADMIN_TOKEN is needed for ruleset automation and must be configured separately before activation. Secrets are referenced by name only. The optional CODEX_REVIEW_MODEL variable overrides gpt-5.5. Do not rerun paid reviews manually.

Every releasable PR adds a .changeset/<name>.md file with front matter containing "skills-validation": patch (or minor/major), then human-readable release notes. Docs-only and pure action-pin updates are exempt under the checker. The prepared release workflow waits for CI and security on the same main commit and publishes those notes. No deploy or signing workflow exists.

Expected fixture defects need approved scope and containment evidence; tooling remains subject to ordinary review. The [fixture policy](docs/repository-controls.md#intentionally-flawed-fixtures) does not exclude files from CodeQL or weaken security gates. The fixture specification, implementation and independent model runs are later approval checkpoints.

## Reference provenance

Template: project-template ded9fcfb24cbe0bb741c2aed71d9a42bb1ffd0af. Review/control scripts: Switchboard 05c4af6d3b62058d0da2df1fc14a37e8395f47dd. Thin hook: Waveform_One 86de63a88e97675c2aab3d36ce2160cd8f73ac06. Voxa 26d57c26905d55dcfd33fe89179edff024f76c92 was inspected for CI/security patterns.

Adaptations use Node 22, enforce staged validation and 80% line coverage, reject empty test suites and scanner errors, verify saved rulesets, and wait for both main validations before release. Local regression tests accompany these changes. Repository ownership is tinyrobotcompany/skills-validation.

### Trusted security gate bootstrap

See [the approved trust-boundary decision](docs/adr/0001-trusted-security-gate.md) for the initial bootstrap and activation limits. Security Audit now uses `pull_request_target`: its workflow and checkers come from approved base code, while candidate files are scanned as data. This new gate cannot validate PR #2 before its workflow exists on main. Local tampering regressions establish implementation evidence; a subsequent hosted run is still required. The existing Codex event policy does not enable Security Audit: add its separately scoped event policy before relying on hosted enforcement. Ruleset main-push automation remains as explicitly approved; supplying `REPO_ADMIN_TOKEN` requires the separate activation checkpoint.
