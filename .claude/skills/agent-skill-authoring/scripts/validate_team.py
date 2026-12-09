#!/usr/bin/env python3
"""Validate .claude/agents and .claude/skills against the team conventions.

Run from the repository root:  python3 .claude/skills/agent-skill-authoring/scripts/validate_team.py
Exits non-zero if any check fails.

Also checks the Step 7 knowledge folders: every agent has knowledge/<name>/docs/ and knowledge/<name>/examples/
with at least one file each, and its definition has a "## Before you answer" section that points to that folder.

Note: `claude plugin validate .` does NOT inspect .claude/agents or .claude/skills in a project folder
(it reports "contents": [] and passes; verified with Claude Code 2.1.340, see knowledge/meta-agent/). This script is the real check.
"""
import pathlib
import re
import sys

import yaml

ROOT = pathlib.Path(__file__).resolve().parents[4]
AGENTS = ROOT / ".claude" / "agents"
SKILLS = ROOT / ".claude" / "skills"
KNOWLEDGE = ROOT / "knowledge"
EXPECTED_AGENTS = {
    "orchestrator", "meta-agent", "opencv-js-expert", "webassembly-expert",
    "indexeddb-expert", "ui-designer-apple-liquid-glass", "ux-designer-apple-hig",
    "frontend-engineer", "qa-test-engineer", "netlify-deployment-engineer",
}
KNOWN_AGENT_FIELDS = {
    "name", "description", "tools", "disallowedTools", "model", "permissionMode",
    "maxTurns", "autoCompactWindow", "skills", "mcpServers", "hooks", "memory",
    "background", "omitClaudeMd", "effort", "isolation", "color", "initialPrompt",
    "experimental",
}
KNOWN_SKILL_FIELDS = {
    "name", "description", "when_to_use", "argument-hint", "arguments",
    "disable-model-invocation", "user-invocable", "allowed-tools", "disallowed-tools",
    "model", "effort", "context", "agent", "background", "hooks", "paths", "shell",
    "metadata", "license", "compatibility",
}
ALLOWED_MODELS = {"opus", "sonnet", "haiku"}  # Step 8 policy, docs/agent-brains.md
BRAINS = ROOT / "docs" / "agent-brains.md"
NAME_RE = re.compile(r"^[a-z0-9][a-z0-9-]*$")
errors = []


def frontmatter(path):
    text = path.read_text(encoding="utf-8")
    if not text.startswith("---\n"):
        errors.append(f"{path}: opening '---' is not on line 1")
        return {}, text
    end = text.find("\n---", 4)
    if end == -1:
        errors.append(f"{path}: no closing '---'")
        return {}, text
    try:
        data = yaml.safe_load(text[4:end]) or {}
    except yaml.YAMLError as exc:
        errors.append(f"{path}: YAML error: {exc}")
        data = {}
    return data, text[end + 4:]


# Skills
skills = {}
for skill_md in sorted(SKILLS.glob("*/SKILL.md")):
    folder = skill_md.parent.name
    fm, body = frontmatter(skill_md)
    name = fm.get("name", folder)
    if name != folder:
        errors.append(f"{skill_md}: name '{name}' != folder '{folder}'")
    if not NAME_RE.match(folder) or folder in {"synced"} or folder.startswith("anthropic-skills"):
        errors.append(f"{skill_md}: invalid skill folder name")
    if not fm.get("description"):
        errors.append(f"{skill_md}: missing description")
    elif len(str(fm.get("description", "")) + str(fm.get("when_to_use", ""))) > 1536:
        errors.append(f"{skill_md}: description + when_to_use > 1536 chars")
    unknown = set(fm) - KNOWN_SKILL_FIELDS
    if unknown:
        errors.append(f"{skill_md}: unknown fields {sorted(unknown)}")
    lines = body.count("\n")
    if lines > 500:
        errors.append(f"{skill_md}: body has {lines} lines (> 500)")
    skills[folder] = fm

# Agents
agent_names, used_skills, agent_meta = {}, {}, {}
for agent_md in sorted(AGENTS.glob("*.md")):
    fm, body = frontmatter(agent_md)
    name = fm.get("name")
    if not name:
        errors.append(f"{agent_md}: missing name")
        continue
    if not NAME_RE.match(name) or len(name) > 256:
        errors.append(f"{agent_md}: invalid name '{name}'")
    if name in agent_names:
        errors.append(f"{agent_md}: duplicate name '{name}'")
    agent_names[name] = agent_md
    if not fm.get("description"):
        errors.append(f"{agent_md}: missing description")
    unknown = set(fm) - KNOWN_AGENT_FIELDS
    if unknown:
        errors.append(f"{agent_md}: unknown fields {sorted(unknown)}")
    if not body.strip():
        errors.append(f"{agent_md}: empty system prompt")
    agent_skills = fm.get("skills") or []
    if len(agent_skills) > 32:
        errors.append(f"{agent_md}: more than 32 preloaded skills")
    for s in agent_skills:
        used_skills.setdefault(s, []).append(name)
        if s not in skills:
            errors.append(f"{agent_md}: references missing skill '{s}'")
        elif str(skills[s].get("disable-model-invocation", "")).lower() in {"true", "yes", "on", "1"}:
            errors.append(f"{agent_md}: preloads '{s}', which sets disable-model-invocation")
    # Step 8: model, persona name and personality, matching docs/agent-brains.md.
    if fm.get("model") not in ALLOWED_MODELS:
        errors.append(f"{agent_md}: model '{fm.get('model')}' not in {sorted(ALLOWED_MODELS)}")
    persona = re.search(r"^You are \*\*([A-Z][a-z]+)\*\*", body, re.M)
    if not persona:
        errors.append(f"{agent_md}: intro line does not start 'You are **<Name>**'")
    if not re.search(r"^## Personality\n\S", body, re.M):
        errors.append(f"{agent_md}: no '## Personality' section")
    agent_meta[name] = (persona.group(1) if persona else None, fm.get("model"))
    # Step 7: knowledge folder and the instruction to read it first.
    kdir = KNOWLEDGE / name
    for sub in ("docs", "examples"):
        files = [f for f in (kdir / sub).rglob("*") if f.is_file()] if (kdir / sub).is_dir() else []
        if not files:
            errors.append(f"{agent_md}: knowledge/{name}/{sub}/ is missing or empty")
    section = re.search(r"^## Before you answer\n(.*?)(?=^## |\Z)", body, re.M | re.S)
    if not section:
        errors.append(f"{agent_md}: no '## Before you answer' section")
    elif f"knowledge/{name}/" not in section.group(1):
        errors.append(f"{agent_md}: 'Before you answer' does not point to knowledge/{name}/")

missing = EXPECTED_AGENTS - set(agent_names)
extra = set(agent_names) - EXPECTED_AGENTS
if missing:
    errors.append(f"missing agents: {sorted(missing)}")
if extra:
    errors.append(f"agents not in roster: {sorted(extra)}")
# Step 8: the docs/agent-brains.md table must match the definitions exactly.
if not BRAINS.exists():
    errors.append("docs/agent-brains.md is missing")
else:
    rows = {}
    for line in BRAINS.read_text(encoding="utf-8").splitlines():
        m = re.match(r"^\| `([a-z0-9-]+)` \| ([^|]+?) \| `([a-z]+)` \|.*\| \[`knowledge/([a-z0-9-]+)/`\]", line)
        if m:
            rows[m.group(1)] = (m.group(2).strip(), m.group(3), m.group(4))
    for n, (pname, model) in agent_meta.items():
        if n not in rows:
            errors.append(f"docs/agent-brains.md: no row for '{n}'")
        elif rows[n] != (pname, model, n):
            errors.append(f"docs/agent-brains.md: row for '{n}' is {rows[n]}, definition has {(pname, model, n)}")
    for n in set(rows) - set(agent_meta):
        errors.append(f"docs/agent-brains.md: row for unknown agent '{n}'")
    names = [v[0] for v in agent_meta.values()]
    if len(set(names)) != len(names):
        errors.append(f"persona names are not unique: {sorted(names)}")
for s in skills:
    if s not in used_skills:
        errors.append(f"skill '{s}' is not preloaded by any agent")

print(f"Agents: {len(agent_names)}/{len(EXPECTED_AGENTS)}   Skills: {len(skills)}")
for n in sorted(agent_names):
    d = KNOWLEDGE / n
    count = lambda sub: sum(1 for f in (d / sub).rglob("*") if f.is_file()) if (d / sub).is_dir() else 0
    pname, model = agent_meta.get(n, (None, None))
    print(f"  {n:32} {str(pname):7} {str(model):7} knowledge docs: {count('docs'):2}  examples: {count('examples'):2}")
for s in sorted(used_skills):
    print(f"  {s:28} <- {', '.join(sorted(used_skills[s]))}")
if errors:
    print("\nFAILED:")
    for e in errors:
        print("  -", e)
    sys.exit(1)
print("\nAll checks passed.")
