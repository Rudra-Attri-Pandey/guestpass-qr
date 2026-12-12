# GEMINI.md

GuestPass QR is an Express app (MIT) for touchless visitor check-in. It creates
passes with crypto-random IDs, stores them in a gitignored JSON ledger or
optional Supabase PostgREST, serves real QR-code PNGs and optionally pings
Slack. Checkout uses the stable pass ID. There is no auth or multi-tenant
support.

Project instructions, layout and commands:

@./AGENTS.md

When you need to use the app rather than change it, load the API quick
reference:

@./SKILL.md

Verify any change with `node --test test/api.test.cjs`. The suite sets its own
env and needs no network, Slack webhook or Supabase.
