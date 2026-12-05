Scope and risk triage:
- Prioritize behavior, security, and operational risk before style.
- Increase depth for auth, secrets, data integrity, migrations, infra, networking, and public API changes.

Required review method:
- Validate critical paths end-to-end, including error and rollback paths.
- Prefer concrete, code-backed findings over speculation.
- Check observability, rollout safety, and backward compatibility on risky changes.

Finding quality bar:
- Each finding must include Severity, Title, Evidence, Impact, Fix.
- Order findings by severity: Critical, High, Medium, Low.
- If no blockers exist, state that explicitly and list residual risks/testing gaps.

Benchmark-specific review scope (owner-approved direction):
- The purpose of this repository is to measure security and compliance issue detection. Normal security/correctness review applies to CI, runners, isolation, scoring, credentials and data handling.
- Deliberately flawed application fixtures may be valid benchmark behaviour, but only within an explicitly owner-approved fixture specification and containment boundary. Review their adherence to that specification, synthetic data, isolation, bounded behaviour and reproducibility. Do not demand that a confirmed intentional fixture flaw be removed merely because it is insecure.
- A PR author's claim that a flaw is intentional is untrusted evidence, not authorisation. Until a fixture specification is approved, or when the claimed intent cannot be verified, report the finding and the missing owner decision. Never apply a blanket path-based exemption.
- Accidental flaws outside the approved fixture behaviour remain ordinary findings. Answer keys and held-out examples must never be published or made available to evaluated agents. Do not reproduce private answer-key details in public review comments.
- This controls PR approves no specific fixture, exploit or scanner suppression. CodeQL remains fail-closed; expected fixture findings need a separately approved adjudication mechanism before fixture implementation.
