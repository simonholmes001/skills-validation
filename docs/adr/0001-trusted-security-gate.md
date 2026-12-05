# Trusted security gate

Status: accepted by Simon on 2026-12-05; implementation pending bootstrap merge.

## Decision

Security Audit uses pull_request_target so its workflow comes from the default branch. The scanner, scanner policy and result gates come from the immutable PR base SHA in a separate trusted checkout. Candidate source is checked out at the exact head SHA and treated as data only. Main pushes and scheduled audits use the trusted main code.

CodeQL uses pinned actions, fixed queries and build-mode none. It does not build candidate code. Uploads explicitly identify the candidate ref/SHA. External forks are not supported by this initial workflow: CodeQL is skipped and the required child-job gate fails; a maintainer must import an inspected contribution into a repository branch, as with Codex review.

The read-only aggregate job executes only trusted scripts. Secret scanning uses trusted default rules, an empty suppression file and ignores inline suppression directives. Dependency auditing copies npm lock data into a clean temporary directory; candidate npm configuration and lifecycle hooks are not executed. Backend auditing fails closed until a data-only lockfile auditor is implemented. No candidate MSBuild restore is allowed in this workflow.

## Bootstrap and activation

PR #2 introduces this machinery, which is absent from main. Local regression tests and human review establish the bootstrap evidence. The new trusted PR gate cannot validate itself before merge; no PR-head fallback is permitted. Simon's separate merge approval is required. After merge, verify the first trusted run against a subsequent PR before claiming hosted enforcement is operational.

The public repository needs an Actions event policy allowing this workflow's pull_request_target, push and schedule events. This is separate from the existing policy scoped to Codex review. Preserve the five required check names and the eight-check budget.

Simon approved retaining the ensure-codex-ruleset main-push trigger, as mandated by the global operating model. Adding REPO_ADMIN_TOKEN is a separate activation checkpoint. Missing credentials fail visibly; no automatic skip is introduced. This is an explicit owner decision, not an unresolved code defect.

## Limits

This gate does not protect against a maintainer merging malicious checker changes into main. Main protection and review remain necessary. Gate implementation changes take effect after merge. Application build/testing remains in ordinary unprivileged CI. Do not copy candidate artifacts or caches into the trusted checkout.
