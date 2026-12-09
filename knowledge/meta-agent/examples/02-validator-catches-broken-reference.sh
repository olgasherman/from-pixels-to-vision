#!/usr/bin/env bash
# Meta-agent example 02: prove the validator catches mistakes (a validator that never fails proves nothing).
# Copies .claude/, knowledge/ and docs/ to a temp folder (same layout, so the script finds its root there),
# injects one defect at a time, and expects validate_team.py to fail with the right message.
set -u
cd "$(git rev-parse --show-toplevel)"
fail=0
check() { if [ "$2" = 0 ]; then echo "PASS $1${3:+ ($3)}"; else echo "FAIL $1${3:+ ($3)}"; fail=1; fi; }
tmp=$(mktemp -d); trap 'rm -rf "$tmp"' EXIT

fresh() { rm -rf "$tmp/r"; mkdir -p "$tmp/r"; cp -r .claude knowledge docs "$tmp/r/"; }
validate() { python3 "$tmp/r/.claude/skills/agent-skill-authoring/scripts/validate_team.py" 2>&1; }
expect_fail() {  # $1 = description, $2 = text the error must contain
  out=$(validate); rc=$?
  [ $rc -ne 0 ] && grep -qF -- "$2" <<<"$out"; check "$1" $? "$2"
}

fresh; validate >/dev/null; check "unmodified copy passes" $?

fresh; sed -i 's/^  - worker-messaging$/  - worker-mesaging/' "$tmp/r/.claude/agents/frontend-engineer.md"
expect_fail "misspelled skill reference is caught" "references missing skill 'worker-mesaging'"

fresh; rm -rf "$tmp/r/knowledge/indexeddb-expert/examples"
expect_fail "missing examples folder is caught" "knowledge/indexeddb-expert/examples/ is missing or empty"

fresh; sed -i 's/^## Before you answer$/## Before you start/' "$tmp/r/.claude/agents/opencv-js-expert.md"
expect_fail "missing 'Before you answer' section is caught" "opencv-js-expert.md: no '## Before you answer' section"

fresh; sed -i '0,/^description:/s/^description:/descripton:/' "$tmp/r/.claude/skills/web-accessibility/SKILL.md"
expect_fail "misspelled frontmatter field is caught" "unknown fields ['descripton']"
fresh; sed -i 's/^model: opus$/model: haiku/' "$tmp/r/.claude/agents/webassembly-expert.md"
expect_fail "model changed without updating docs/agent-brains.md is caught" "row for 'webassembly-expert'"

fresh; sed -i 's/^## Personality$/## Style/' "$tmp/r/.claude/agents/qa-test-engineer.md"
expect_fail "missing Personality section is caught" "qa-test-engineer.md: no '## Personality' section"
exit $fail
