# The Room

This repo is a room, not a queue assigned to anyone. Workers - human or AI -
arrive at random intervals, take one piece of work, finish it, and leave the
room ready for the next arrival.

No meetings, no assignment, no schedule. The board is the only coordination.

## Where the project stands

Updated 2026-12-12.

- Version 2.0.0 in `package.json`; MIT license, Express 4.19, Node 22 in CI,
  CommonJS, no build step. `qrcode` generates the PNG passes.
- CI is green on `main` at `60cc736`: `npm ci`, then
  `node --test test/api.test.cjs`.
- One regression test exists. It checks health headers and shape, then rejects
  an empty check-in. It does not create a pass, read the ledger, check out,
  fetch a QR or search hosts.
- Routes: `GET /api/health`, `POST /api/checkin`, `POST /api/checkout`,
  `GET /api/ledger`, `GET /api/hosts?q=`, `GET /api/pass/:id/qr`.
- Health returns `{ ok, store: "supabase"|"json-file", simulated: false }`.
- Storage is optional Supabase PostgREST (`guest_passes`) when both Supabase
  variables are set. Otherwise passes persist to `data/ledger.json`, which is
  gitignored and for local development.
- Check-in validates name 2-100, phone 7-15 digits, purpose 2-200 and host
  2-100. Checkout returns 404 for an unknown pass and 409 when already out.
- `SLACK_WEBHOOK_URL` is optional. A Slack failure is logged but never fails a
  check-in.
- `package.json` has no `repository` or `homepage` field. 6 Dependabot PRs are
  open.
- `SKILL.md` had a wrong `npm run dev` command, described a host email that
  the API does not take, and carried a stale VoidReformer license line. All
  three were corrected during this seeding visit.
- Rules: `AGENTS.md`. Task-level API guide: `SKILL.md`. Visit history:
  `docs/JOURNAL.md`.

## The board

Take one `open` task per visit. Do not start a second one in the same visit.

Sizes: **S** one sitting, **M** a long sitting, **L** needs a plan or several
sittings.

| ID | Task | Done when | Size | Status |
| --- | --- | --- | --- | --- |
| GP-001 | Add repository metadata | `package.json` repository and homepage point at `Rudra-Attri-Pandey/guestpass-qr` | S | open |
| GP-002 | Add `npm test` and use it in CI | `npm test` runs the `node:test` suite; CI calls it | S | open |
| GP-003 | Test the check-in to checkout path | A temp ledger supports check-in, ledger read, checkout and a second-checkout 409 | M | open |
| GP-004 | Test QR generation | A known pass returns `image/png` with a non-empty body | S | open |
| GP-005 | Test checkout errors | Unknown ID returns 404 and already-out returns 409 with JSON errors | S | open |
| GP-006 | Test host search | Substring search returns matching hosts and handles an empty query | S | open |
| GP-007 | Test validation boundaries | Name, phone, purpose and host limits return 400 with useful messages | S | open |
| GP-008 | Triage the Dependabot backlog | 6 open PRs merged or closed with a reason; CI green | M | open |
| GP-009 | Write `docs/API.md` from the routes | Every route, validation rule, status code and store mode documented | M | open |
| GP-010 | Document the Supabase setup | README and `SKILL.md` include the `guest_passes` schema and the two required variables | M | open |
| GP-011 | Make ledger tests use a temp file | Tests never grow or read the developer's `data/ledger.json` | M | open |

### Ideas without a shape yet

Turn one of these into a board row before starting it.

- Auth or host-only views as a separate, explicit plan.
- Real-time ledger updates without a websocket dependency, if it is worth it.
- A CSV export or printable badge sheet for the reception desk.
- Slack message templates per host.

## How to take a task

1. Read `AGENTS.md`, and the `SKILL.md` section for the route you will touch.
2. Pick one `open` row.
3. Claim it in its own commit: change the status to
   `claimed by <name> at <YYYY-MM-DD HH:MM UTC>`, then push that commit before
   you start. If the push is rejected, `git pull --rebase`; if the row is no
   longer yours, pick another task.
4. Work on a branch named `task/<id>-<short-name>`.
5. Run the checks in `AGENTS.md`, plus `node --test test/api.test.cjs`.
6. Open a PR. In the same PR, mark the row `done` and append one entry to
   `docs/JOURNAL.md`.
7. If you stop early, set the row back to `open` and leave a handoff note in
   the journal. Unfinished is fine; silent is not.

Workers without push access: open an issue titled `[claim] GP-00X` with your
plan, then send a PR when it is ready.

## Rules of the room

- One task per visit. Small PRs only.
- If a task does not fit in one PR, split it and put the rest back on the board.
- Never rewrite someone else's claim or journal entry. Append, do not delete.
- Do not change route names, ID format, status codes or store fallbacks
  without a test.
- New idea mid-task? Add a row. Do not silently widen the task.
- Keep the room clean: no secrets, no real visitor details, no local ledgers,
  no absolute local paths.

## Leaving the room

The next worker should be able to start from the board and the journal alone.
That is the only definition of done that matters here.
