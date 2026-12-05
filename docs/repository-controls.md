# Repository controls and activation checklist

## Current scope

PR #1 is merged at a12ad6f24cca9c84d68516d2b13afd6cd85d25e3. This second change is proposed in PR #2 and is not merged. The repository has an active Actions event policy allowing `pull_request_target` only for `.github/workflows/codex-pr-review.yaml`. The review runs on opening, reopening, ready-for-review and every push to a non-draft PR. Main protection still requires activation after merge; no model benchmark or application deployment has run.

## Check matrix

| Workflow | Trigger | Visible checks |
|---|---|---|
| Branch CI | push to feature-type branches | Branch Validation |
| CI | push to main; PR opened/synchronize/reopened | CI Required |
| PR Checks | PR opened/edited/synchronize/reopened | Branch Name; PR Title (Conventional Commits) |
| Codex PR Review | PR opened/synchronize/reopened/ready_for_review; non-draft | Codex Review |
| Security Audit | main push; PR opened/synchronize/reopened; weekly | CodeQL Analysis; Security Audit Required; GitHub's CodeQL summary |
| Ensure Required Checks | main push; explicitly approved manual dispatch | Configure Required Checks (not a PR check) |
| Release | completed CI or Security Audit on main | Release (not a PR check) |

Eight visible checks are budgeted on a typical PR, including Branch Validation from its head-branch push and GitHub's CodeQL summary. Branch Validation has a distinct name so it cannot duplicate CI Required. All current validation is cheap repository automation; application-specific path selection and coverage gates must be added with the relevant component. Unconfigured backend/frontend/functions/firmware/ios directories fail validation visibly.

Exactly five checks are intended to be required on main: Branch Name, PR Title (Conventional Commits), CI Required, Security Audit Required, Codex Review. The ruleset requires a PR, strict up-to-date checks, no force push and no deletion. Sole maintainer: zero required human approvals. Existing bypass actors stop automation for owner review. The script reads back the saved rule before reporting success.

Security Audit Required runs the secret, workflow and dependency scans as named steps and gates the separate CodeQL job and SARIF evidence. Missing/malformed results and failed/cancelled/skipped children fail. High-severity findings remain blocking, including in potential future fixtures; no paths or rules are suppressed in this change.

## Local verification

Run sh scripts/test.sh, or npm test. The hook runs the same entry point with --staged. It enforces 80% Node line coverage and rejects zero executed tests. Shell tests also verify staged-snapshot behaviour and linked worktrees. Fixtures and caches stay under .artifacts/.

Run sh scripts/security.sh for full-history and staged secret scans, action pins/permissions and dependency audit. Gitleaks v8.24.3 is built from commit 107a41827bb6698dbbff756b2300537774a1d84c into .artifacts/tools; Go and network access are needed for a fresh build. The cached executable is trusted local build output. Its negative self-test accepts only exit 1 (leak found), not a crash or missing-tool error. Root npm dependencies are currently empty. No backend, frontend or infrastructure is present.

## Secrets and owner actions before activation

- OPENAI_API_KEY was verified present by name after the repository transfer. It is consumed only by the Codex provider step. Live review on this change remains unverified until publication is approved.
- REPO_ADMIN_TOKEN is needed by the main-only ruleset workflow, with repository Administration write permission. It was not present in the last secret-name inventory. Supply it through GitHub settings, never through chat or committed files. Alternatively, the owner can approve a one-time ruleset operation separately; preparing this PR does not authorise that operation.
- Verify the check inventory after publication. GitGuardian appeared before the transfer. The organisation installation inventory did not list it, but that is not proof no check will be added. If it persists, owner action is needed to reconcile the single-scanner policy and eight-check budget. No app access has been changed.
- Dependabot proposes monthly grouped Actions updates, with security updates separate. Its automatically named branches do not satisfy the owner's strict branch regex; import approved updates to a conforming ci/ branch rather than exempting the bot from that rule. A branch-name exception needs owner approval.
- Before claiming protection is active, read back the live ruleset and verify required checks against their actual producers. Offline tests alone do not prove GitHub enforcement.

## Releases

A CI or Security Audit completion triggers a validation lookup for that exact main push SHA. Both latest runs must have completed successfully. A pending/failed/missing run produces no release; the other completion can recheck later. Lookup errors fail visibly. PR runs cannot authorise release.

Before planning and again before publication, the workflow fetches `origin/main`; stale validated commits are skipped successfully. The publisher also queries remote main before tagging, before pushing the tag and immediately before publishing. If main advances after this run pushes a new tag, that tag is removed and publication is skipped. Pre-existing tags are preserved. These checks reduce the race window; GitHub does not provide an atomic transaction spanning a main-ref comparison and release publication. Changesets must contain exactly the `"skills-validation"` package entry. Pending changeset notes determine the version and release body. The workflow tags only the validated SHA and publishes notes grouped by major/minor/patch. A retry after tagging reuses the same tag and notes; tags without notes are rejected. No application deployment or signing is configured. Merging this workflow would enable automatic GitHub Releases after main validation, so that consequence is part of the future merge approval.

## Intentionally flawed fixtures

Simon approved keeping Codex review with benchmark-specific criteria. Review normal tooling for safety and correctness. Review intentional defects against an approved fixture specification, containment, synthetic data and private verification evidence. Neither a directory name nor an untrusted PR statement establishes that a defect is intended.

The fixture specification and exact CodeQL finding-adjudication mechanism remain a later approval checkpoint. This change does not weaken scanner gates or publish answer keys. Public development fixtures are distinct from privately held-out evaluation cases. No fixture or evaluation is implemented by this controls change.

## Evidence limitations

Local tests mock GitHub and OpenAI calls; they spend no model tokens and make no ruleset mutations. Hosted CodeQL, latest-head Codex review, observed check count, live enforcement and publication remain unverified until their respective approvals and executions. Reference provenance is retained in README.

### Trusted security gate bootstrap

See [the approved trust-boundary decision](adr/0001-trusted-security-gate.md) for the initial bootstrap and activation limits. Security Audit now uses `pull_request_target`: its workflow and checkers come from approved base code, while candidate files are scanned as data. This new gate cannot validate PR #2 before its workflow exists on main. Local tampering regressions establish implementation evidence; a subsequent hosted run is still required. The existing Codex event policy does not enable Security Audit: add its separately scoped event policy before relying on hosted enforcement. Ruleset main-push automation remains as explicitly approved; supplying `REPO_ADMIN_TOKEN` requires the separate activation checkpoint.
