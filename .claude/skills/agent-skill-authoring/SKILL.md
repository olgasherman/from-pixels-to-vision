---
name: agent-skill-authoring
description: Conventions for writing and maintaining this project's Claude Code subagents (.claude/agents/*.md) and project skills (.claude/skills/<name>/SKILL.md). Use when creating, editing, auditing or validating an agent or skill definition.
user-invocable: false
---

# Agent and skill authoring conventions

Source of truth: the official docs at <https://code.claude.com/docs/en/sub-agents> and <https://code.claude.com/docs/en/skills>, plus the approved roster in `docs/expert-roster.md`.

## Subagent files (`.claude/agents/<name>.md`)
- The opening `---` must be line 1. Otherwise the file is treated as documentation and skipped.
- Required fields are `name` (lowercase-hyphen, no `:`, unique) and `description`. A file with no `description` is skipped.
- Use the field names exactly as written: `tools`, `disallowedTools`, `model`, `permissionMode`, `skills`, `memory`, `color`, `effort`, `maxTurns`. Claude Code silently ignores unknown fields.
- `description` says **when to delegate**, in one or two sentences. Keep it short, because all descriptions share a 15,000-token budget.
- `tools` grants only what the role needs. Include `Agent` only for the orchestrator. Never add `Skill` just to preload skills; use `skills:` instead.
- `skills:` preloads the **full** skill content at startup (32 at most). List only skills the agent uses on most tasks.
- Body structure (the system prompt): Role → Owns → Responsibilities → Boundaries → Inputs → Output / handoff. Keep it under about 80 lines.
- Deferred to later steps, so do not add them yet:
  - `model` and `effort` (Step 8: model assignment);
  - personality and voice text (Step 8);
  - `memory` and per-agent knowledge folders (Step 7).

## Skill files (`.claude/skills/<skill-name>/SKILL.md`)
- The folder name is the skill name: lowercase-hyphen, never `synced` and never `anthropic-skills*`.
- Frontmatter: `name`, `description` (the key use case first, under 1,536 characters), and `user-invocable: false` for background knowledge.
- **Never** set `disable-model-invocation: true` on a skill an agent preloads. Preloading would silently fail.
- Body: state rules, not narrative. Put the most important rules first, because compaction keeps only the start. Stay under 500 lines; these skills aim for under 120.
- Cite research by path and section (for example `docs/01-opencv-js.md §1.4`) instead of copying it. Keep the evidence labels (✅ 🔎 🧮 ⚠️).
- A skill exists only if **two or more agents** share it, or it is a core role competency in the roster's skills matrix. Do not duplicate content across skills.

## Validation checklist (run after every change)
Checks 1–4 are automated: `python3 .claude/skills/agent-skill-authoring/scripts/validate_team.py` (run from the repo root).

1. Each agent has `name` and `description`, YAML parses, and the name is unique.
2. Every name in any `skills:` list has a matching `.claude/skills/<name>/SKILL.md`.
3. No preloaded skill sets `disable-model-invocation: true`.
4. Every skill is preloaded by at least one agent, or is deliberately on demand.
5. `claude plugin validate .claude/agents` and `claude plugin validate .claude/skills` report no errors.
6. `CLAUDE.md` and `docs/expert-roster.md` still match the files on disk.
