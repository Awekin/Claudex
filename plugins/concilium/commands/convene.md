---
description: Convene a council of models (консилиум) - Codex and Antigravity models answer independently, Claude checks their claims and gives one decision
argument-hint: "[--big] [--members codex,hydrogen-high,argon,opus] [--review] <question, decision or what to review>"
allowed-tools: Skill, Agent, Read, Grep, Glob, Bash(git:*)
---

Load the `concilium:concilium` skill with the Skill tool and follow it exactly for this request.

Raw request:
$ARGUMENTS

Flags (not part of the question):
- `--big`: the big council (add Argon).
- `--members a,b,...`: seat exactly these members (`codex`, `hydrogen-high`, `argon`, `opus`, `sonnet`).
- `--review`: the question is a review of the current changes (`git diff`; staged and branch changes too).

If the request has no question, ask what the council should decide.
