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
- Body structure (the system prompt): intro line (persona) → **Personality** → **Before you answer** → Role → Owns → Responsibilities → Boundaries → Inputs → Output / handoff. Keep it under about 100 lines.
- **Before you answer** (required, checked by the validator): read every file in `knowledge/<name>/` (glob it, since files get added) plus `knowledge/test-results.md`; prefer that material over recollection; label anything not covered ⚠️.
- `model:` is required: `opus`, `sonnet` or `haiku` per the Step 8 policy in `docs/agent-brains.md`. Don't add `effort` or `memory` without the user's approval.
- The intro line names the persona: `You are **<Name>**, the <role> (\`<agent>\`) …`, followed by a short `## Personality` section (working style only; it never overrides rules).
- Any model or personality change updates `docs/agent-brains.md` in the same commit; the validator checks that the two match.

## Skill files (`.claude/skills/<skill-name>/SKILL.md`)
- The folder name is the skill name: lowercase-hyphen, never `synced` and never `anthropic-skills*`.
- Frontmatter: `name`, `description` (the key use case first, under 1,536 characters), and `user-invocable: false` for background knowledge.
- **Never** set `disable-model-invocation: true` on a skill an agent preloads. Preloading would silently fail.
- Body: state rules, not narrative. Put the most important rules first, because compaction keeps only the start. Stay under 500 lines; these skills aim for under 120.
- Cite research by path and section (for example `docs/01-opencv-js.md §1.4`) instead of copying it. Keep the evidence labels (✅ 🔎 🧮 ⚠️).
- A skill exists only if **two or more agents** share it, or it is a core role competency in the roster's skills matrix. Do not duplicate content across skills.

## Knowledge folders (`knowledge/<agent-name>/`, Step 7)
- `docs/`: reference notes. Each starts with a Sources table (official URL + how it was actually read; say so when a site was not reachable) and labels every claim ✅ 🔎 🧮 ⚠️.
- `examples/`: two or three small worked examples for the role. A runnable example is registered in `knowledge/tools/run-examples.mjs` and must pass; anything else starts with **UNTESTED** and says why.
- Regenerate `knowledge/test-results.md` after changing an example: `OPENCV_JS=<path> node knowledge/tools/run-examples.mjs`.
- When an example contradicts `docs/` or a skill, fix the doc or skill in the same change and say so (e.g. the Step 7 `Symbol.dispose` correction).
- Knowledge examples are reference patterns, **not** application code. They never go into `site/` unchanged.

## Validation checklist (run after every change)
Checks 1–5 and 7 are automated: `python3 .claude/skills/agent-skill-authoring/scripts/validate_team.py` (run from the repo root).

1. Each agent has `name` and `description`, YAML parses, and the name is unique.
2. Every name in any `skills:` list has a matching `.claude/skills/<name>/SKILL.md`.
3. No preloaded skill sets `disable-model-invocation: true`.
4. Every skill is preloaded by at least one agent, or is deliberately on demand.
5. Every agent has non-empty `knowledge/<name>/docs/` and `examples/`, and a `## Before you answer` section that names `knowledge/<name>/`.
- **Do not rely on `claude plugin validate`** for this team: on `.claude/`, `.claude/agents` or `.claude/skills` it reports `"contents": []` and passes even with broken YAML (🔎 Claude Code 2.1.340; `knowledge/meta-agent/examples/01-validate-team-and-cli-limits.sh`). It validates plugin folders, not project agents.
6. `CLAUDE.md` and `docs/expert-roster.md` still match the files on disk.
7. Every agent has an allowed `model:`, a persona name and a `## Personality` section, and its row in `docs/agent-brains.md` matches (name, model, knowledge folder).
