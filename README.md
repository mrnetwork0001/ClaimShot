# ClaimShot — Consumer Refund & Compensation Operator

Built for **Merry Shipmas 2026** targeting:
- **Main Challenge:** Linq — One Text Away (iMessage/SMS operator + zero-login companion page)
- **Power-Up 1:** Nebius Token Factory (open-weight structured evidence extraction + live `{ model, latencyMs, tokensPerSec }` badge)
- **Power-Up 2:** Luxor Agent Cloud (`@luxorai/sandbox` microVM deterministic statutory verification & digest)

## What ClaimShot Does
Drop a delayed flight screenshot, smashed holiday package photo, or surprise junk-fee bill — via web or iMessage — and get:
1. **Verified Statutory Payout Calculation** (EU261, UK261 with Haversine airport-pair distance, US DOT 14 CFR Part 259/250, Montreal Convention baggage, UPS/FedEx/USPS/FTC carrier rules, and FCBA 15 U.S.C. § 1666 junk-fee disputes).
2. **Submission-Ready PDF Demand Packet** (Case ID, statutory citation table, formal written demand letter, evidence checklist, and Day-1 / Day-7 / Day-14 escalation ladder).
3. **Direct Carrier Claim Portal Link & Shareable Recovery Card** (`/claim/<caseId>`).

## Quickstart (Local)
```bash
cp .env.example .env.local
npm install
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) — zero login wall.

## Connecting Live Sponsor Keys (`.env.local`)
- **Linq:** Claim your Merry Shipmas Sandbox at `https://linqapp.com/s/events/merry-shipmas`. Set `NEXT_PUBLIC_LINQ_PHONE_E164`, `LINQ_WEBHOOK_SECRET` (`whsec_...`), `LINQ_API_TOKEN`, and `LINQ_ENABLE_LIVE_REPLIES=true`. Point webhook to `https://<your-domain>/api/linq/webhook`.
- **Nebius Token Factory:** Create an API key at `https://dev.nebius.com/token-factory`. Set `NEBIUS_API_KEY`, `NEBIUS_BASE_URL=https://api.tokenfactory.nebius.com/v1`, and an active `NEBIUS_MODEL_ID`.
- **Luxor Agent Cloud:** Claim $250 in event credits at `https://luxor.ai/events/merry-shipmas` and set `LUXOR_API_KEY`.

## Required Merry Shipmas Endpoints
- `GET /` — Public companion page (zero login wall) + above-the-fold one-tap `sms:` START button
- `GET /api/health` — Live health & sponsor configuration status
- `GET /api/turns` — Latest 5 PII-redacted conversation turns
- `POST /api/brain` — Web operator tester (identical pipeline to Linq)
- `POST /api/linq/webhook` — Verified Standard Webhooks handler (300s replay guard, duplicate dedup, echo filter)
- `POST /api/packet` — Compiles formal downloadable PDF Demand Packet

## 30-Second Judge Walkthrough
1. Open the live URL (zero login wall).
2. Click **"BA117 LHR → JFK (4.5h Delay)"** (or enter your own flight/package/fee).
3. Inspect the **£520 UK261** payout, live **Nebius** `{ model, latencyMs, tokensPerSec }` badge, and **Luxor Sandbox** execution digest.
4. Click **Download PDF Packet** to open the formal multi-section Demand Packet.
5. Inspect `/api/health`, `/api/turns` (PII-redacted), and tap **Text START on iMessage**.

## Run Offline Verification Tests
```bash
npm run build
npm test
```
