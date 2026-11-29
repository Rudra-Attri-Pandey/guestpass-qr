# GuestPass QR — Skill: Visitor Check-In with QR Passes

## What this skill does
GuestPass QR is a touchless office visitor check-in system. The check-in form POSTs to an Express backend that stores passes in a JSON-file ledger, serves real QR-code PNGs, and optionally pings Slack on arrival.

## Capabilities
- **Visitor check-in form** — Web-based visitor registration
- **Real QR code PNGs** — Scannable passes generated on check-in
- **JSON-file ledger** — All visits stored in structured JSON
- **Reception console** — Renders from `/api/ledger` endpoint
- **Optional Slack ping** — Notifies host on visitor arrival
- **Express backend** — Real REST API, no frontend framework

## How to invoke
```bash
git clone https://github.com/Rudra-Attri-Pandey/guestpass-qr.git
cd guestpass-qr
npm install
npm run dev
# Open http://localhost:3014

# Live app: https://guestpass-qr.vercel.app
```

## Input/Output
- **Input:** Visitor name, company, host email, visit purpose
- **Output:** QR pass PNG, ledger entry, optional Slack notification

## Stack
- Express.js + JSON file ledger
- QR code generation library

## License
MIT License 2026 — VoidReformer
