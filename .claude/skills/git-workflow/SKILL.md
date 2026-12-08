---
name: git-workflow
description: Commit, branch and push conventions for this repository. Use when staging, committing or pushing changes, or when preparing work for review.
user-invocable: false
---

# Git workflow

- **Branch:** `main` is the published branch, and Netlify deploys from it. Push to `main` only when the orchestrator or the user asks for it.
- **Small commits, one concern each.** Examples: one agent's module, one learning step, one config change.
- **Message format:** an imperative subject of 72 characters or fewer (`Add HSV threshold worker job`), a blank line, then a body explaining *why*. Mention the owning agent in the body when it helps reviewers.
- **Before committing:**
  1. `git status` and `git diff --staged`: only intended files are staged.
  2. No secrets, `.env`, `.netlify/`, `node_modules/`, test artifacts or personal photos.
  3. Relevant checks pass (tests for code, validation for `.claude/` files).
- **Never** force-push, rewrite published history or skip hooks.
- **Ownership:** only change files your role owns (see `CLAUDE.md`). Ask the owner, through the orchestrator, for changes elsewhere.
- **Vendored files:** `opencv-4.13.0.js` is committed once, unchanged. Its SHA-256 must match `docs/01-opencv-js.md §1.1`.
