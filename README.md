# GuestPass QR — Office Check-In (real backend)

[![CI](https://github.com/Rudra-Attri-Pandey/guestpass-qr/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/Rudra-Attri-Pandey/guestpass-qr/actions/workflows/ci.yml)

**Touchless visitor management system featuring QR-code passes, digital check-ins, and JSON-based visitor records.**

> **[Open the live app →](https://guestpass-qr.vercel.app)**
>
> Free to use. This repository contains the source for the private pilot.

Touchless office register: the check-in form POSTs to an Express backend,
which stores passes in a JSON-file ledger, serves real QR-code PNGs, and
optionally pings Slack. The reception console renders from `/api/ledger`
and checks out by stable pass ID (no row indexes — the old reversed-index
bug is fixed by design).

---

## Working on this repo (humans and agents)

This repo is a room: take one task from the board, finish it, and leave the
journal entry that helps the next worker.

- [`AGENTS.md`](AGENTS.md) - rules, layout and commands
- [`SKILL.md`](SKILL.md) - task-level API and usage guide
- [`ROOM.md`](ROOM.md) - current state, board and claim protocol
- [`docs/JOURNAL.md`](docs/JOURNAL.md) - append-only visit history

Verify a change with `node --test test/api.test.cjs`. Claude Code and Gemini
CLI/Antigravity load `CLAUDE.md` and `GEMINI.md`; other agents can start from
`llms.txt`.

---

## Run

```bash
npm install
npm start        # http://localhost:3014 (or first free 3014-3099)
```

Copy `.env.example` to `.env` to override defaults:

| Var | Effect |
| --- | ------ |
| `PORT` | Preferred port (default `3014`) |
| `CORS_ORIGINS` | Comma-separated allowed origins (default `http://localhost:3014`) |
| `SLACK_WEBHOOK_URL` | If set, check-ins POST a notice (best-effort, never fails the check-in); if unset, skipped with a log line |
| `SUPABASE_URL` + `SUPABASE_SERVICE_ROLE_KEY` | If **both** set, passes persist to Supabase (`guest_passes` via PostgREST) — source of truth across restarts; if unset, local JSON-file store (dev mode) |

## API

- `GET /api/health` returns `{ ok, store: "supabase"|"json-file", simulated: false }`.
- `POST /api/checkin` `{name, phone, purpose, host}` → `201 {pass:{id,name,host,checked_in_at,status}}`
  - Validation: name 2-100, phone 7-15 digits, purpose 2-200, host 2-100 chars → `400` otherwise.
  - ID: `GP-YYYYMMDD-XXXXXX` (crypto random), verified unique against the store.
- `POST /api/checkout` `{id}` → `200 {pass}`; `404` unknown id, `409` already checked out.
- `GET /api/ledger` → `{passes newest-first, count}`.
- `GET /api/hosts?q=` → `{hosts[]}` simple substring host search.
- `GET /api/pass/:id/qr` → PNG of the pass payload `{id,name,host,checked_in_at}`; frontend shows it via `<img src="/api/pass/ID/qr">`.

Store: dual-mode. When `SUPABASE_URL` + `SUPABASE_SERVICE_ROLE_KEY` are set, data persists to Supabase (`guest_passes` table via PostgREST — pass IDs are uniqueness-checked before insert). Unset, it falls back to `data/ledger.json` (gitignored, local dev mode). The active store is logged at boot and reported by `GET /api/health` (`store: supabase` / `json-file`).

## What is real / what is not

- ✅ Real: validation, collision-free IDs, stable-ID checkout, Supabase persistence (when configured; file ledger otherwise), real QR PNGs, host search, offline fallback queue (localStorage, clearly labeled), toasts, HTML escaping.
- ❌ Not yet: realtime websocket updates, SMS/Twilio alerts, auth/multi-tenant. Slack only if `SLACK_WEBHOOK_URL` is set.

## Prototype notes (fixed)

- Checkout no longer uses row indexes (fixes the `reverse()` bug).
- QR is a real PNG from `qrcode`, not CSS.
- IDs are crypto-random + uniqueness-checked, not `Math.random()` 5-digit.
- Phone/purpose/host are validated server-side (400 on bad input).

## Private pilot access

Hosted deployments require HTTP Basic authentication on data routes. The
health endpoint stays available for monitoring and omits record counts when
private access is active. Set `APP_ACCESS_PASSWORD` to a randomly generated
password of at least 24 characters in the server environment and redeploy.
Use `operator` as the username and serve the app over HTTPS. If the password
is missing or too short, hosted data routes return HTTP 503.

The password grants access to the shared pilot dataset. Give it only to
trusted operators. A public launch needs an isolated demo using synthetic
records, or accounts with per-user authorization.

---

## Launch readiness check (18 Dec 2026)

- **Live app:** https://guestpass-qr.vercel.app
- **Source:** https://github.com/Rudra-Attri-Pandey/guestpass-qr
- **Screenshots:** ![Dashboard](docs/screenshots/dashboard.png)

  _Genuine capture of this app running against synthetic data during the launch audit on 18 Dec 2026; not a mockup. Promotional graphics are stored separately and labeled as promotional._
- **Tests:** `npm install` then `node --test test/api.test.cjs`. The same command runs in CI on every push.
- **Deployment status:** the CORS/auth remediation in this branch is **not yet deployed to production**. Local and CI results are local evidence only; hosted verification is pending a redeploy.

- **Verified locally:** validation, collision-free pass IDs, check-in / checkout / ledger / host search, and real QR PNGs served by `GET /api/pass/:id/qr` all work against the local JSON-file store with synthetic visitors.
- **Fixed in this change:** the confirmation screen no longer claims "notified via Slack/SMS". Slack is the only notification channel, is best-effort, and is skipped when `SLACK_WEBHOOK_URL` is unset; `POST /api/checkin` now returns `notify: "slack" | "none"` and the UI states the real delivery result. There is no SMS integration.
- **Private pilot access (required in production):** hosted deployments require HTTP Basic auth configured with `APP_ACCESS_PASSWORD` (random, 24+ chars, username `operator`). The health endpoint stays public and omits record counts while private access is active. Without the variable, hosted data routes return `503` — the current hosted deployment is in that state until configured and redeployed.
- **Known limitations:** no realtime updates, no SMS/Twilio, no multi-tenant accounts, and no export/download endpoint. The shared pilot password grants access to the whole dataset; a public demo needs synthetic data or per-user authorization.
