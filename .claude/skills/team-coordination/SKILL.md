---
name: team-coordination
description: How the ten-agent team plans, delegates, runs independent experts in parallel, sequences dependent work and manages handoffs. Use when planning a phase, assigning tasks, deciding what can run in parallel, or integrating specialist results.
user-invocable: false
---

# Team coordination

## Golden rules
1. **One owner per task.** Every task names exactly one owning agent, plus any reviewers. The ownership map in `CLAUDE.md` decides ties.
2. **Parallel when independent, sequential when dependent.** If two tasks neither read nor write each other's outputs, launch them in the same turn. Otherwise chain them, passing the first agent's handoff report to the next.
3. **Contracts before code.** When two specialties meet (worker ↔ frontend, storage ↔ frontend, OpenCV ↔ worker), the owner first writes a short interface note: function names, message shapes, data types. Others build against that note.
4. **Scope guard.** Reject work that adds a backend, login, AI inference, a framework or build step without a decision, or **more than one new control per learning step**.
5. **The user approves phase gates.** Do not start the next phase until the current one meets its exit criteria and the user agrees.

## Phases, parallel groups and exit criteria

| Phase | Runs in parallel | Then (sequential) | Exit criteria |
|---|---|---|---|
| 1. Design | `ux-designer-apple-hig` (flow, states, copy) ‖ `ui-designer-apple-liquid-glass` (tokens, components) | `opencv-js-expert` reviews the explanations for accuracy | `docs/design/` approved |
| 2. Foundations | `webassembly-expert` (worker, loader, protocol) ‖ `opencv-js-expert` (processing functions) ‖ `indexeddb-expert` (storage module) ‖ `qa-test-engineer` (verification backlog → tests) ‖ `netlify-deployment-engineer` (vendor OpenCV, `netlify.toml`) | Interface notes reviewed by `frontend-engineer` | Modules pass their unit and browser checks |
| 3. Build | `frontend-engineer` builds steps 1→5 **in order** | Each step goes to Wren for a UX check | All five steps work end to end |
| 4. Test | `qa-test-engineer` | Defects go to their owners (who may work in parallel), then re-test | Smoke test green, heap flat, accessibility pass |
| 5. Deploy | `netlify-deployment-engineer` | `qa-test-engineer` runs the smoke test on the live URL | Headers verified, live smoke test green |

`meta-agent` runs alongside every phase whenever the team itself needs to change.

## Delegation message template
```
Task: <one sentence>
Owner: <agent>   Reviewers: <agents or none>
Inputs: <files / docs sections / prior handoff reports>
Interface/contract: <link or "n/a">
Done when: <checkable criteria>
Do not: <explicit out-of-scope items>
```

## Handling handoffs
- Every agent ends with the handoff report from `evidence-based-docs`.
- The orchestrator reads it and forwards **only the relevant parts** to the next agent. It routes ⚠️ assumptions to `qa-test-engineer` for verification.
- If a handoff report is missing or a check failed, send the task back to its owner. Do not let another agent quietly fix it.
- Record cross-cutting decisions in `docs/decisions.md`: date, decision, owner, evidence.

## Practical limits (from the Claude Code docs)
- Subagents start with a fresh context, so pass everything they need in the delegation message.
- Subagents can nest up to 3 levels by default. Only the orchestrator delegates; specialists do not spawn agents.
- Every result returns to the orchestrator's context, so ask for concise reports, not full file dumps.
