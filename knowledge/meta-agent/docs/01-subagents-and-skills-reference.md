# Claude Code subagents and skills: the facts this team relies on

Reference note for `meta-agent`.

## Sources
| Source | Official URL | How it was read |
|---|---|---|
| Subagents | <https://code.claude.com/docs/en/sub-agents> | Markdown version of the page (`sub-agents.md`), downloaded in Steps 6–7 |
| Skills | <https://code.claude.com/docs/en/skills> | `skills.md` |
| Memory (CLAUDE.md) | <https://code.claude.com/docs/en/memory> | `memory.md` |
| Best practices | <https://code.claude.com/docs/en/best-practices> | `best-practices.md` |
| Agent teams | <https://code.claude.com/docs/en/agent-teams> | `agent-teams.md` |
| Docs index | <https://code.claude.com/docs/llms.txt> | `llms.txt` |
| Project | `.claude/skills/agent-skill-authoring/SKILL.md`; `docs/expert-roster.md` | repository |

## Subagents (✅ quotes from `sub-agents.md`)
- "Each subagent runs in its own context window with a custom system prompt, specific tool access, and your permission rules." Context: "Fresh context with the prompt you pass". **Everything a subagent needs must be in the delegation message or in files it is told to read.** That is why every agent has a knowledge folder and a "Before you answer" section.
- `skills` field: "Skills to preload into the subagent's context at startup. The full skill content is injected, not only the description."
- `tools` field: "Inherits every tool available to subagents if omitted. If no entry in the list resolves to a tool, the subagent usually fails to launch".
- Parallel work: the docs show "Research the authentication, database, and API modules in parallel using separate subagents", the basis of the orchestrator's parallel groups.
- Subagents work within one session. Background agents and cross-session messaging are separate features (not used by this team).

## Skills (✅ `skills.md`)
- "Every skill needs a `SKILL.md` file with two parts: YAML frontmatter … and markdown content". The `description` tells Claude when to use it.
- This team's convention (skill `agent-skill-authoring`): shared skills are preloaded through `skills:` and set `user-invocable: false`. They must **not** set `disable-model-invocation` (the validator enforces this).

## CLAUDE.md (✅ `memory.md`)
- "Each Claude Code session begins with a fresh context window. CLAUDE.md files and auto memory carry knowledge across sessions". The project CLAUDE.md holds the team table and coordination rules.

## Knowledge folders (Step 7 convention)
- `knowledge/<agent>/docs/`: reference notes with official URLs, how each was read, and ✅/🔎/🧮/⚠️ labels.
- `knowledge/<agent>/examples/`: two or three small worked examples. Runnable ones are registered in `knowledge/tools/run-examples.mjs`; the others say **UNTESTED** at the top.
- Each agent definition has `## Before you answer`, which tells the agent to read its whole folder plus `knowledge/test-results.md` first.
