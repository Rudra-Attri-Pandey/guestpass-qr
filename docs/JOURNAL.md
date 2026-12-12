# Journal

Append-only. One entry per visit, newest at the bottom. Date, worker, what
changed, and anything the next worker needs to know.

## 2026-12-12 - room opened, agent entry points added

Worker: OpenCode agent

- Added `AGENTS.md`, `CLAUDE.md`, `GEMINI.md`, `llms.txt` and this journal.
- Added `ROOM.md` with 11 board rows.
- Added the pull request template and a short agent section in `README.md`.
- Corrected `SKILL.md`: `npm start` instead of the nonexistent `npm run dev`,
  host name instead of host email, and the license line now says MIT by
  Rudra-Attri-Pandey instead of the stale VoidReformer text.
- Verified: clean tree at `60cc736`, CI green, and
  `node --test test/api.test.cjs` passes 1/1 with no env.
- Note: the existing test only rejects an empty check-in. The first real
  check-in test should use a temporary ledger (GP-003 and GP-011).

Next worker: GP-001 and GP-002 are mechanical. GP-003 is the useful one; it
covers the path the product exists for. Do not commit `.env`, `data/`, real
visitor details or Slack webhook URLs.
