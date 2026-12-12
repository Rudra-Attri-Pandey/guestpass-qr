# CLAUDE.md

GuestPass QR is an Express app (MIT) for touchless visitor check-in. It creates
passes with crypto-random IDs, stores them in a gitignored JSON ledger or
optional Supabase PostgREST, serves real QR-code PNGs and optionally pings
Slack. Checkout uses the stable pass ID. There is no auth or multi-tenant
support.

Repo rules, layout and commands live in `AGENTS.md` and are imported below.
Task-level usage lives in `SKILL.md`.

@AGENTS.md

@SKILL.md

## Quick check before you finish

```bash
npm ci
node --test test/api.test.cjs
```
