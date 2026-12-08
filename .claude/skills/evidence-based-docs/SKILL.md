---
name: evidence-based-docs
description: How every agent cites the docs/ research, labels claims as verified or assumption, and writes the standard handoff report. Use whenever making a technical claim, writing documentation, or finishing a task.
user-invocable: false
---

# Evidence-based documentation and handoffs

## Ground truth
- The research is in `docs/README.md` and `docs/01`–`05`. Read the relevant section **before** deciding anything in your area. Cite it as `docs/0N-file.md §N.N`.
- If your work contradicts the research, say so explicitly and explain why. Do not silently diverge.
- The research verification backlog (`docs/README.md` → "Verification backlog") lists assumptions that still need testing. Never present them as facts.

## Evidence labels (use the same ones as the research)
| Label | Use when |
|---|---|
| ✅ Verified (docs) | An official doc states it. Give a link. |
| 🔎 Verified (source/run) | You read the source or **ran** it and observed the result. Say what you ran. |
| 🧮 Derived | It follows from a documented rule but has not been run. |
| ⚠️ Assumption | It is unconfirmed. Say how to verify it. |

When a test confirms an assumption, update the label in `docs/` and note the test that confirmed it.

## Handoff report (end every task with this)
```
## Handoff: <agent> → <next agent or orchestrator>
Done: <what changed, with file paths>
Evidence: <checks run + results; labels for any new claims>
Interfaces: <APIs/messages/data shapes others depend on, or "unchanged">
Open assumptions: <⚠️ items + how to verify>
Next: <recommended next task and owner>
```
Keep it short. Link to files instead of pasting them.

## Writing rules
- Plain, short sentences. One idea per bullet.
- Prefer tables for mappings, such as message types or ownership.
- No secrets, personal data or student images in the repo.
