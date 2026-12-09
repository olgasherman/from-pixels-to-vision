# Validating the team: what each tool really checks

Reference note for `meta-agent`.

## Sources
| Source | Where |
|---|---|
| Project validator | `.claude/skills/agent-skill-authoring/scripts/validate_team.py` |
| Claude Code CLI | `claude plugin validate --help` (Claude Code 2.1.340, run in this environment) |
| Plugins reference | <https://code.claude.com/docs/en/plugins-reference> (⚠️ not re-read in Step 7; listed in `llms.txt`) |

## `validate_team.py` (the real check)
| Checks | Since |
|---|---|
| Skill folder = `name`; description present and ≤ 1536 chars with `when_to_use`; known frontmatter fields only; body ≤ 500 lines | Step 6 |
| Agent `name` valid and unique; description; known fields; non-empty prompt; ≤ 32 skills; every `skills:` entry exists; no preloaded skill sets `disable-model-invocation`; all ten roster agents present; every skill used | Step 6 |
| `knowledge/<name>/docs/` and `examples/` exist and are non-empty; a `## Before you answer` section that mentions `knowledge/<name>/` | **Step 7** |
| `model:` is opus, sonnet or haiku; the intro names a unique persona; a `## Personality` section exists; the `docs/agent-brains.md` row matches (name, model, knowledge folder) | **Step 8** |
- 🔎 run (`../examples/02-validator-catches-broken-reference.sh`): it fails, with the right message, on a misspelled skill reference, a missing examples folder, a missing "Before you answer" section, a misspelled frontmatter field, a model changed without updating `docs/agent-brains.md`, and a missing Personality section.

## `claude plugin validate` (useful for plugins only)
- 🔎 run (`../examples/01-validate-team-and-cli-limits.sh`): on a **project folder** (`.claude/agents`, `.claude/skills`) the JSON report has `"contents": []`, and it exits 0 **even with broken YAML**. It does not inspect project agents or skills.
- On a **plugin** folder (`.claude-plugin/plugin.json`, `agents/`, `skills/`) it lists what the plugin provides, adds directory warnings (README, LICENSE, icon) and still passed broken agent YAML in our test.
- **Correction to Step 6:** Step 6 reported "`claude plugin validate .` passed" as evidence. That pass was vacuous. Only `validate_team.py` counts as evidence for this team.

## Routine
```bash
python3 .claude/skills/agent-skill-authoring/scripts/validate_team.py
OPENCV_JS=/path/to/opencv-4.13.0.js node knowledge/tools/run-examples.mjs   # regenerates knowledge/test-results.md
```
