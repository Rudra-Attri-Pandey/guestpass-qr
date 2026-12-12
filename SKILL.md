# GuestPass QR - Application guide

Touchless office visitor check-in with real QR-code PNG passes, a JSON-file or
Supabase ledger, stable-ID checkout, host search and an optional Slack notice.
The receiver is a single Express app with no build step. No auth, no
multi-tenant support.

## What this skill does

- Creates a visitor pass with a crypto-random `GP-YYYYMMDD-XXXXXX` ID.
- Serves a real QR PNG for the pass payload.
- Records check-in and checkout in a ledger.
- Reports the active store through `GET /api/health`.
- Optionally posts a best-effort Slack notice on arrival.

## Local usage

```bash
npm install
npm start
```

Default port: 3014, or the first free port in 3014-3099. Express.js backend.
Existing package manifest declares MIT; licensing terms are unchanged.

Copy `.env.example` to `.env` to override defaults:

| Variable | Effect |
| --- | --- |
| `PORT` | Preferred port (default 3014) |
| `CORS_ORIGINS` | Comma-separated allowed origins |
| `SLACK_WEBHOOK_URL` | Optional best-effort arrival notice; never fails a check-in |
| `SUPABASE_URL` + `SUPABASE_SERVICE_ROLE_KEY` | When both are set, persist to Supabase `guest_passes`; otherwise use `data/ledger.json` |

## API

- `POST /api/checkin` `{ name, phone, purpose, host }` -> `201 { pass }`.
  Validation: name 2-100, phone 7-15 digits, purpose 2-200, host 2-100; `400`
  otherwise.
- `POST /api/checkout` `{ id }` -> `200 { pass }`; `404` for an unknown ID,
  `409` when already checked out.
- `GET /api/ledger` -> `{ passes, count }`, newest first.
- `GET /api/hosts?q=` -> `{ hosts }`, simple substring search.
- `GET /api/pass/:id/qr` -> PNG of the pass payload.
- `GET /api/health` -> `{ ok, store: "supabase"|"json-file", simulated: false }`.

## Verify

```bash
node --test test/api.test.cjs
```

The suite boots the app on a random port and needs no network, Slack webhook
or Supabase. It currently checks health and an empty check-in only. There is no
`npm test` script yet.

## License

MIT License 2026 - Rudra-Attri-Pandey.
