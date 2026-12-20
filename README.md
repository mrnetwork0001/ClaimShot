# ClaimShot

Text a delayed flight, a crushed parcel or a surprise fee. Get the payout the rules require and a ready-to-send PDF demand letter. No login.

**Live:** https://claim-shot.vercel.app · **iMessage:** text `START` to +1 (415) 825-1922

Built for Merry Shipmas 2026:
- **Main challenge:** Linq, One Text Away
- **Power-Up:** Nebius Token Factory (open-model extraction on the user-facing path)
- **Power-Up:** Luxor Agent Cloud (payout recalculated inside a Linux sandbox)

## What happens to a message

1. **Linq** delivers the iMessage to `POST /api/linq/webhook`. The webhook checks the Standard Webhooks signature (`webhook-id`, `webhook-timestamp`, `webhook-signature`, 300 second replay window), drops duplicates and outbound echoes, and replies in the same thread.
2. **Nebius Token Factory** (`nvidia/Nemotron-3.5-Super-VL`, set with `NEBIUS_MODEL_ID`) reads the text or screenshot and returns structured facts as JSON: carrier, flight number, route, delay, amounts, date. Thinking is turned off for this call so the answer comes back in about a second. The UI shows the live model name, latency, tokens per second and whether the model or the local parser read the facts.
3. If facts are missing or the message is not a claim, ClaimShot asks for what it needs instead of guessing.
4. The **statutory engine** (`src/lib/statutory.ts`) applies the written rules: EU261 and UK261 (departure airport first, Haversine distance bands, 50% long-haul reduction, weather exemption), US DOT 14 CFR Part 259 refunds and Part 250 denied boarding, Montreal Convention baggage and delay damages, carrier liability plus the FTC merchandise rule for parcels, and FCBA disputes for card-billed fees. It writes the demand letter, evidence checklist and escalation ladder.
5. **Luxor Agent Cloud** starts a sandbox (`@luxorai/sandbox`) and runs a Python job that recomputes the payout from the same facts and compares it with the server result. The sandbox ID, exit code, duration and digest are shown with the result.
6. The claim is stored, a redacted turn is added to the public mirror, and the reply links to `/claim/<caseId>` with the PDF packet.

## Endpoints

| Route | Purpose |
|---|---|
| `GET /` | Companion page with the one-tap `sms:` START button, live workbench and FAQ |
| `GET /api/health` | Configuration status for Linq, Nebius, Luxor and the store |
| `GET /api/turns` | Last 5 conversation turns; phone numbers and emails redacted server-side |
| `POST /api/brain` | Web tester running the same pipeline as iMessage (`{ "text": "..." }`, optional `imageDataUrl`) |
| `POST /api/linq/webhook` | Linq inbound messages |
| `GET /claim/:caseId` | Shareable recovery card |
| `GET /api/packet?caseId=` | PDF demand packet |

## Run locally

```bash
cp .env.example .env.local   # add your keys
npm install
npm run dev                  # http://localhost:3000
```

On serverless hosting, connect Upstash Redis (claims, turns and webhook dedup must survive across instances). On a single long-running server the in-memory store is enough.

## Tests

```bash
npm test                                              # offline unit checks
BASE_URL=https://claim-shot.vercel.app npm run test:e2e   # end-to-end against a deployment
```

The end-to-end test runs real Nebius extractions and Luxor sandboxes, so it uses a few cents of credit per run.

## Limits

ClaimShot is consumer-rights automation, not legal advice. It covers common cases and simplifies some rules (for example, EU261 cancellation notice periods). Claims are kept for 24 hours. `/api/brain` is rate limited per connection.
