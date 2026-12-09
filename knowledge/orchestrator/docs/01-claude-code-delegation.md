# Delegating with Claude Code subagents: parallel groups and handoffs

Reference note for `orchestrator`.

## Sources
| Source | Official URL | How it was read |
|---|---|---|
| Subagents | <https://code.claude.com/docs/en/sub-agents> | Markdown version (`sub-agents.md`) |
| Best practices | <https://code.claude.com/docs/en/best-practices> | `best-practices.md` |
| Agent teams | <https://code.claude.com/docs/en/agent-teams> | `agent-teams.md` (not used by this team; read for contrast) |
| Project | CLAUDE.md coordination rules; skills `team-coordination`, `evidence-based-docs` | repository |

## Facts (✅ docs)
- Subagents get a "Fresh context with the prompt you pass". The delegation message must carry the inputs: file paths, `docs/` sections, the knowledge folder and earlier handoff excerpts.
- Subagents run in their own context window and "return only the summary". The orchestrator therefore requires the handoff report format, so the summary is checkable.
- Independent research "in parallel using separate subagents" is a documented pattern. The orchestrator issues all independent tasks **in the same turn**.
- The `skills:` field preloads full skill content into each specialist. The orchestrator does not need to paste skill text into delegation messages.

## How the orchestrator applies them
| Rule | Source |
|---|---|
| Launch all tasks of one parallel group in one turn | sub-agents docs; CLAUDE.md rule 2 |
| Use the delegation template (Task / Owner / Inputs / Contract / Done when / Do not) | `team-coordination` |
| Check every handoff against "done when"; send gaps back to the **owner** | `team-coordination` → Handling handoffs |
| Forward only the relevant parts of a report | `team-coordination` |
| Route every ⚠️ to `qa-test-engineer` | CLAUDE.md rule 6 |
| Ask the user at each phase gate | CLAUDE.md rule 7 |
| Tell each specialist to read `knowledge/<agent>/` first (it is also in their definition) | Step 7 |

See `../examples/01-foundations-parallel-plan.md` and `../examples/02-handoff-review-and-rejection.md`.
