#!/usr/bin/env bash
# Meta-agent example 01: validate the team, and know what each validator really checks.
#  (a) validate_team.py on the real repository must pass (agents, skills, knowledge folders, "Before you answer").
#  (b) `claude plugin validate` on a project folder does NOT inspect .claude/agents or .claude/skills:
#      its JSON report lists no contents and still succeeds, even with broken YAML. So it is not a team check.
# Run from the repository root: bash knowledge/meta-agent/examples/01-validate-team-and-cli-limits.sh
set -u
cd "$(git rev-parse --show-toplevel)"
fail=0
check() { if [ "$2" = 0 ]; then echo "PASS $1${3:+ ($3)}"; else echo "FAIL $1${3:+ ($3)}"; fail=1; fi; }

out=$(python3 .claude/skills/agent-skill-authoring/scripts/validate_team.py 2>&1); rc=$?
check "validate_team.py passes on the repository" $rc "$(grep -m1 '^Agents:' <<<"$out")"

if command -v claude >/dev/null; then
  tmp=$(mktemp -d); trap 'rm -rf "$tmp"' EXIT
  mkdir -p "$tmp/.claude/agents"
  printf -- '---\nname: broken\ndescription: [unclosed\n---\nbody\n' > "$tmp/.claude/agents/broken.md"
  json=$(claude plugin validate --json "$tmp" 2>/dev/null); rc=$?
  contents=$(python3 -c 'import json,sys; print(len(json.load(sys.stdin)["contents"]))' <<<"$json")
  [ "$contents" = 0 ]; check "claude plugin validate lists no contents for a .claude/ project folder" $? "contents: $contents, CLI $(claude --version | cut -d' ' -f1)"
  [ $rc = 0 ]; check "…and exits 0 even with broken agent YAML, so it cannot replace validate_team.py" $?
else
  echo "NOTE claude CLI not installed; part (b) skipped"
fi
exit $fail
