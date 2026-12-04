# Benchmark plan

## Agreed scope

Compare Codex and Claude independently, each with and without the matching custom skill, on identical frozen application evidence. Cover security (including SQL injection and prompt injection), GDPR, and EU AI Act issue detection. This measures each model's improvement from skills, not merely its ability to find defects.

Use a fictional recruitment service, synthetic accounts and a local .NET 10 implementation. No production deployment or real candidate data. Build a correct baseline and verify controlled defect variants with private ground-truth tests. Add clean controls and cases requiring an insufficient-evidence conclusion. Source review and live-model prompt-injection execution are separate experiments. A fake provider cannot demonstrate a live model's susceptibility.

## Isolation

Public development fixtures are not a held-out evaluation. Keep scoring keys, defect maps, private verification tests and held-out examples outside the public repository and outside each reviewing agent's accessible filesystem. Do not rely on an instruction telling the agent not to read them. Evaluation workspaces must be explicit allowlist exports without Git history, benchmark tests, issues, reports or owner-global instructions. An isolated process configuration alone does not establish filesystem isolation; verify denied access to canary files before any scored run.

Baseline sessions must not load global AGENTS.md, CLAUDE.md, custom skills, memory or previous findings. Skill-enabled sessions receive the exact frozen skill and its required references. Record all loaded files and their hashes. Keep the fixture version, requested scope, tools, reference access and budget identical within each paired comparison; skill context is the intended treatment.

## Experimental record

Record provider, explicit model/version, CLI version, reasoning settings when available, prompt hash, fixture hash, skill hash, allowed tools, token/time budget, repetition index, order, timestamps, actual usage and termination reason. Randomise paired run order using a recorded seed and repeat independently. A blocked or incomplete run is not a zero-finding success. Never rerun selectively to improve a score.

Score issue detection, unsupported findings, evidence accuracy and appropriate uncertainty against a separately reviewed key. Deduplicate findings; map paraphrases through blinded adjudication, not exact string matching. Report raw counts and denominators alongside precision/recall. Report clean-control false positives separately, and distinguish undiscovered real issues from incorrect reports. Legal expectations need dated authoritative sources and applicability facts; ambiguous expectations must be adjudicated before scoring.

## Execution checkpoint

No agent evaluation is authorised by this document. Simon approves the actual outgoing assignments, including model, scope and budget, before sending them. This document records the previously agreed design; it does not claim that fixtures, a runner, legal answer keys or benchmark results exist yet.
