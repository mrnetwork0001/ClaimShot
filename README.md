# ClaimShot

[![Merry Shipmas 2026](https://img.shields.io/badge/Merry%20Shipmas%202026-Linq%20%C2%B7%20Nebius%20%C2%B7%20Luxor-14532d)](#for-the-judges)
[![CI](https://github.com/mrnetwork0001/ClaimShot/actions/workflows/ci.yml/badge.svg)](https://github.com/mrnetwork0001/ClaimShot/actions/workflows/ci.yml)
[![LIVE](https://img.shields.io/badge/LIVE-iMessage%20%2B%20web-a3e635)](#check-it-yourself-in-90-seconds)
[![payouts correct](https://img.shields.io/badge/payouts%20correct-18%20of%2018-2f855a)](#measured)
[![median reply](https://img.shields.io/badge/median%20reply-1.8%20s-2f855a)](#measured)
[![Luxor recompute agreed](https://img.shields.io/badge/Luxor%20recompute%20agreed-18%20of%2018-2f855a)](#measured)
[![live checks](https://img.shields.io/badge/live%20checks-14%20of%2014-2f855a)](#check-it-yourself-in-90-seconds)
[![demo video](https://img.shields.io/badge/demo-58%20s%20video-c53030)](https://www.youtube.com/watch?v=DgAtV23uPNE)

**Text ClaimShot about a delayed flight, a crushed parcel or a surprise fee, and within a few seconds it tells you what you are owed, why, and hands you a ready-to-send claim letter.**

Airlines, couriers and hotels count on people not knowing the rules. EU261 sets fixed cash payouts of €250, €400 or €600 for a long delay or cancellation ([Art. 7](https://eur-lex.europa.eu/eli/reg/2004/261/oj)). The UK version pays £220, £350 or £520 ([UK261](https://www.legislation.gov.uk/uksi/2019/278/contents)). US airlines owe a cash refund, not a voucher, for a significant delay you do not fly ([14 CFR 259](https://www.ecfr.gov/current/title-14/chapter-II/subchapter-A/part-259)). At the gate you are usually offered a voucher instead.

> **What it means for a traveller.** Your British Airways flight from London to New York lands 4.5 hours late and the gate agent offers a $100 voucher. You text `START` to ClaimShot, then "BA117 LHR to JFK landed 4.5 hours late". A couple of seconds later the reply reads: *"British Airways owes you £520 in cash because your flight arrived 4.5 hours late. Send the letter by 17 Dec 2032 and say no to vouchers."* The link opens your claim card and a PDF letter that cites the exact article. No app, no account.

**[Demo video](https://www.youtube.com/watch?v=DgAtV23uPNE)** · **[Use it now](https://claim-shot.vercel.app)** · [Text START to +1 (415) 825-1922](sms:+14158251922?&body=START) · [For judges](#for-the-judges) · [Check every number](#check-it-yourself-in-90-seconds)

| | |
|---|---|
| **Use it now** | iMessage: text `START` to **+14158251922**. Web: [claim-shot.vercel.app](https://claim-shot.vercel.app), tap a sample case, no sign-up |
| **For judges** | [The judges' table](#for-the-judges), the [live checks](#check-it-yourself-in-90-seconds) and the [measured table](#measured) |
| **Demo video** | [58 seconds on YouTube](https://www.youtube.com/watch?v=DgAtV23uPNE), recorded on a real iPhone against the live number |
| **Built for** | Merry Shipmas 2026. Main challenge: **Linq, One Text Away**. Power-Ups: **Nebius Token Factory** and **Luxor Agent Cloud** |

![ClaimShot landing page](docs/images/hero.png)

## What only ClaimShot does

- **It answers inside iMessage, in one reply.** No app, no login, no form. The reply carries the amount, the reason and the deadline, plus a link to the letter (1 message after `START`, [measured below](#measured)).
- **The amount comes from written rules, not from the model.** The open model only reads the facts. A deterministic engine applies EU261, UK261, US DOT, the Montreal Convention, carrier tariffs and the FCBA (18 of 18 benchmark payouts matched the rule, 0 off).
- **Every payout is recomputed on a separate Linux computer before you see it.** A Luxor sandbox runs an independent Python version of the rules and must agree (18 of 18 runs agreed, exit code 0).
- **It refuses to guess.** A message without the facts gets a question back, never a made-up number (2 of 2 vague messages asked for details, 0 invented payouts).
- **Plain English first, the law second.** Each result opens with one everyday sentence. The statute, article and maths sit underneath for anyone who wants to check (added in v3 after a tester said the legal wording was hard to follow).
- **It hands you the finished claim.** A PDF packet with the demand letter, evidence checklist and a day-by-day follow-up plan, plus the carrier's claim portal (1 tap from the reply).

## Measured

Produced by [`scripts/evidence/bench-live.mjs`](scripts/evidence/bench-live.mjs) against the live deployment. Raw output: [`docs/evidence/live-bench.json`](docs/evidence/live-bench.json). Read on **20 Dec 2026 at 21:29 UTC**. Six sample cases, three runs each, sequential, from one client, through `POST /api/brain` (the same pipeline the iMessage webhook calls). No runs were excluded.

| What | Measured |
|---|---|
| Claims returned | **18 of 18** |
| Payout equal to what the rule requires | **18 of 18** (£520 UK261, $510 US DOT, $124 carrier, $148 FCBA, €600 EU261, $450 Montreal) |
| Facts read live by Nebius (not the local fallback parser) | **18 of 18**, model `nvidia/Nemotron-3.5-Super-VL` |
| Luxor sandbox recomputed the payout and agreed | **18 of 18** (exit code 0) |
| Vague messages ("hello", "my flight was late") | **2 of 2** asked for details, **0** invented payouts |
| End-to-end time per claim, as the client saw it | median **1.79 s**, p90 2.27 s, slowest 2.95 s (n = 18) |
| Nebius extraction | median **844 ms**, p90 1,052 ms, slowest 1,056 ms; median **294 tokens/s** |
| Luxor sandbox (create, run Python, compare) | median **618 ms**, p90 726 ms, slowest 1,077 ms |
| Real iMessage round trip on an iPhone, send to reply | **3.8 s**, from the [demo video](https://www.youtube.com/watch?v=DgAtV23uPNE) recorded on the live number (one exchange) |
| Keyless live checks ([`verify-live.mjs`](scripts/evidence/verify-live.mjs)) | **14 of 14** pass, also run by CI daily |
| Offline unit tests (`npm test`) | **4 of 4** pass (webhook signature, PII redaction, hashed user id) |

Live conversation aggregates are public at [`/api/stats`](https://claim-shot.vercel.app/api/stats) (latest 50 turns, no message text, no sender ids). A snapshot is in [`docs/evidence/live-turns.json`](docs/evidence/live-turns.json). Those counts include our own tests, and the 50-turn list is shared by both channels, so web benchmark runs push older iMessage turns out.

## Every sponsor feature it uses

### Linq (iMessage)

| Feature | What ClaimShot does with it | Where in the code |
|---|---|---|
| Inbound `message.received` webhook, payload 2026-02-03 | Reads the chat id, sender, text and image parts; skips outbound echoes and reconciled events | `POST` in [`webhook/route.ts`](src/app/api/linq/webhook/route.ts) |
| Standard Webhooks signing | HMAC-SHA256 over `webhook-id.timestamp.body`, 300-second replay guard, constant-time compare | `verifyStandardWebhook` in [`linq.ts`](src/lib/linq.ts) |
| Delivery de-duplication | `SET NX EX 600` on the webhook id so retries never double-reply | `isDuplicateWebhook` in [`store.ts`](src/lib/store.ts) |
| Send a message in the thread | Replies in the same chat, falls back to `to: [phone]` | `sendLinqReply` in [`linq.ts`](src/lib/linq.ts) |
| `START` opt-in | Welcome message, chat recorded as opted in | `markOptIn` in [`store.ts`](src/lib/store.ts) |
| One-tap `sms:` button | `sms:+14158251922?&body=START` above the fold | [`Header.tsx`](src/components/Header.tsx), [`Hero.tsx`](src/components/Hero.tsx) |
| Redacted mirror | Last 5 turns, phones and emails masked before storage | `redactPii` in [`linq.ts`](src/lib/linq.ts), [`/api/turns`](src/app/api/turns/route.ts) |
| Hashed real-user ping | `u_<24 hex>` HMAC of the sender, posted with `X-MS-Ingest-Key` | `hashPersonId`, `pingShipmasTelemetry` in [`linq.ts`](src/lib/linq.ts) |

### Nebius Token Factory (open model on the hot path)

| Feature | What ClaimShot does with it | Where in the code |
|---|---|---|
| OpenAI-compatible `/chat/completions` at `api.tokenfactory.nebius.com/v1` | Turns a text or screenshot into structured claim facts on every message | `extractClaimWithNebius` in [`nebius.ts`](src/lib/nebius.ts) |
| Model from env (`NEBIUS_MODEL_ID`, `NEBIUS_VISION_MODEL_ID`) | `nvidia/Nemotron-3.5-Super-VL` for text and images | [`nebius.ts`](src/lib/nebius.ts), shown live at [`/api/health`](https://claim-shot.vercel.app/api/health) |
| JSON mode plus `chat_template_kwargs: {enable_thinking: false}` | Answers in about 0.8 s instead of spending the token budget on reasoning | `extractClaimWithNebius` in [`nebius.ts`](src/lib/nebius.ts) |
| Usage fields from the response | Live badge: model, latency, tokens per second, prompt and completion tokens | `ResultDossier` in [`ResultDossier.tsx`](src/components/ResultDossier.tsx) |
| Model output validation | Unknowns stay null; missing facts trigger a question | `claimFromModelJson`, `assessCompleteness` in [`nebius.ts`](src/lib/nebius.ts) |

### Luxor Agent Cloud (a real Linux computer per claim)

| Feature | What ClaimShot does with it | Where in the code |
|---|---|---|
| `@luxorai/sandbox` `createAndWait` | Starts a fresh sandbox for each claim | `runLuxorStatutoryVerification` in [`luxor.ts`](src/lib/luxor.ts) |
| `exec("python3", …)` | Runs an independent Python version of the payout rules on the extracted facts | same function |
| Exit code and stdout | Exit 0 only if the sandbox payout equals the server payout; shown with the sandbox id and digest | same function, badge in [`ResultDossier.tsx`](src/components/ResultDossier.tsx) |
| Session teardown and a 15 s guard | The session is closed after the run; a timeout never blocks the reply | same function |

## Check it yourself in 90 seconds

1. **Use it.** Text `START` to **+14158251922** from an iPhone, then describe a delay. Or open [claim-shot.vercel.app](https://claim-shot.vercel.app) and tap **BA117 LHR → JFK**. You should see £520, the plain-English line, a live Nebius badge and a Luxor badge with `exit=0`.
2. **Re-run the live checks** (one real claim, the webhook's signature check, redaction, the PDF):
   ```bash
   node scripts/evidence/verify-live.mjs
   ```
3. **Re-measure** (18 claims, uses a few cents of the owner's credit) or read the public aggregates:
   ```bash
   node scripts/evidence/bench-live.mjs 3
   node scripts/evidence/turn-stats.mjs
   ```

Node 18 or newer. No keys, no install. CI runs step 2 on every push and every day ([workflow](.github/workflows/ci.yml)).

## For the judges

| Judged on | Where to see it |
|---|---|
| **Linq:** a product people use inside iMessage, no app, no login | Text `START` to +14158251922; [real iMessage frame](#what-it-does) |
| **Linq:** real work behind the scenes, done in 2 to 4 messages under 15 s | One reply after `START`; 3.8 s on a real iPhone; 1.79 s median server side ([Measured](#measured)) |
| **Linq:** public companion page, `GET /` and `GET /api/health` return 200, no login wall | [claim-shot.vercel.app](https://claim-shot.vercel.app), [/api/health](https://claim-shot.vercel.app/api/health), checked by [`verify-live.mjs`](scripts/evidence/verify-live.mjs) |
| **Linq:** one-tap `sms:` START button | Top of the page, [`Header.tsx`](src/components/Header.tsx) |
| **Linq:** redacted 5-turn mirror and web brain tester | [/api/turns](https://claim-shot.vercel.app/api/turns), `POST /api/brain`, the "Check a claim" section |
| **Linq:** Standard Webhooks with a 300 s replay guard | `verifyStandardWebhook` in [`linq.ts`](src/lib/linq.ts); unsigned and forged requests get 401 in the live checks |
| **Nebius:** open weights doing load-bearing work on the user-facing path | Every message is read by Nemotron ([table](#nebius-token-factory-open-model-on-the-hot-path)); 18 of 18 live |
| **Nebius:** live model name and latency proof, never hardcoded | The badge on every result reads the API response; [badge screenshot](#what-it-does) |
| **Luxor:** a real task that needs an isolated Linux computer | Each payout recomputed in Python inside a sandbox, 18 of 18 agreed ([table](#luxor-agent-cloud-a-real-linux-computer-per-claim)) |
| Demo | [58 s video](https://www.youtube.com/watch?v=DgAtV23uPNE) |

## Status

| | |
|---|---|
| ✅ | iMessage through Linq: `START`, a claim, a follow-up question when facts are missing |
| ✅ | Web companion page with sample cases, photo upload and the redacted mirror |
| ✅ | Nebius extraction from text and screenshots, live badge |
| ✅ | Luxor sandbox recomputation on every claim |
| ✅ | Rules: EU261, UK261, US DOT Parts 259 and 250, Montreal Convention (bags and delay costs), carrier liability plus the FTC mail-order rule, FCBA fee disputes |
| ✅ | Claim card, PDF packet, carrier claim portal link |
| ✅ | Plain-English summary on every result and reply (v3) |
| ✅ | CI: build, type-check, unit tests, daily live checks |

## Traction

Only figures we can point to:

- **Real users counted by Merry Shipmas: 2**, read on 20 Dec 2026. Testers and voters are counted separately by the platform.
- **We shared ClaimShot with our group chat of over 70 members** so they can try it on their own trips and parcels.
- **Feedback from other builders: 3 notes received.** Two of them led to shipped versions: v2 put real one-tap cases up front and made vague texts get a question instead of a guess; v3 added the plain-English line.

## What it does

| You do | ClaimShot does |
|---|---|
| Text `START` | Replies with what it handles and an example |
| Describe what happened, or send a screenshot | Nebius reads the carrier, flight or tracking number, route, delay and amounts |
| | The engine picks the law (departure airport first, then the carrier), computes distance and payout, and writes the letter |
| | A Luxor sandbox recomputes the payout and must agree |
| Read the reply | One plain sentence, plus a link to the claim card and PDF |
| Open the link | Claim card, legal basis, "how we got this amount", evidence checklist, follow-up plan |

| | |
|---|---|
| ![A real iMessage exchange with the live number](docs/images/imessage.png) | ![Result with the plain-English line](docs/images/result.png) |
| A real exchange on an iPhone, from the demo video. It was recorded before v3; the reply now opens with the plain-English line shown on the right. | The result on the web: amount, plain-English line, legal basis, PDF, portal. |
| ![Live Nebius and Luxor badges](docs/images/proof-badges.png) | ![Redacted operator mirror](docs/images/mirror.png) |
| Every result shows the live Nebius model, latency, tokens per second, and the Luxor sandbox id, exit code and digest. | The public mirror at `/api/turns`: last 5 turns, redacted before storage. |

![Shareable claim card](docs/images/claim-card.png)

## What is real and what is not

| Part | Today |
|---|---|
| Linq iMessage number | Real, live. It is a Linq **sandbox** number, so it can only reply after the person texts first (which `START` does) |
| Nebius extraction | Real calls on every message. If Nebius fails or times out (12 s), a local parser fills in and the badge says so |
| Luxor recomputation | Real sandbox on every claim. If Luxor is unavailable, a local digest is shown and labelled `local-fallback` |
| Payout rules | Real rules, simplified in places (for example, EU261 cancellation notice periods and extraordinary-circumstance edge cases) |
| Claim letters | Generated for the user to send. ClaimShot does not file anything or contact the carrier |
| Storage | Claims are kept 24 hours in Upstash Redis; the turn log keeps the latest 50 turns |
| Hashed real-user ping | Implemented (`pingShipmasTelemetry`), but the ingest key is not set in production yet: [`/api/health`](https://claim-shot.vercel.app/api/health) shows `shipmasTelemetry: false` |
| Legal advice | ClaimShot is consumer-rights automation, not a lawyer |

## Where trust sits

- **No money moves through ClaimShot.** The carrier pays the traveller directly.
- **Keys stay on the server.** Linq, Nebius and Luxor keys are only read in server code; nothing secret is sent to the browser.
- **Phone numbers never leave the server raw.** The mirror is redacted before it is stored, and the user id sent to Merry Shipmas is a keyed HMAC.
- **The model cannot set the amount.** It returns facts; the amount comes from the rule table, and a second computer checks it.

## How it works

```mermaid
flowchart LR
  A[iPhone: iMessage] -->|Linq webhook, signed| B[/api/linq/webhook/]
  W[Web: sample case or photo] --> C[/api/brain/]
  B --> D[runClaimOperator]
  C --> D
  D -->|text or image| E[Nebius Token Factory<br/>Nemotron 3.5 Super VL]
  E -->|facts as JSON| F{Facts complete?}
  F -->|no| Q[Ask one question]
  F -->|yes| G[Statutory engine<br/>statutory.ts]
  G --> H[Luxor sandbox<br/>Python recompute]
  H --> I[(Upstash Redis<br/>claim 24 h, turns)]
  I --> R[Reply: plain line + link]
  R -->|Linq send| A
  R --> P[/claim/caseId + PDF/]
```

## Business model and path to production

Free to use today. The code supports an optional tip or "Pro kit" link (`NEXT_PUBLIC_STRIPE_PAYMENT_LINK`) shown after a successful result.

To go to production: move from the Linq sandbox number to a production line, keep claims longer with user consent, and widen the rules (EU261 notice periods, more carriers' portals, more countries' consumer law).

## Run it yourself

```bash
cp .env.example .env.local   # add your Linq, Nebius and Luxor keys
npm install
npm run dev                  # http://localhost:3000
```

On serverless hosting, connect Upstash Redis so claims, turns and webhook de-duplication survive across instances. On one long-running server the in-memory store is enough.

```bash
npm test                                                 # offline unit checks
BASE_URL=https://claim-shot.vercel.app npm run test:e2e  # end-to-end against a deployment
```

### Endpoints

| Route | Purpose |
|---|---|
| `GET /` | Companion page: one-tap `sms:` START button, sample cases, workbench, mirror, FAQ |
| `GET /api/health` | Which integrations are configured, and the live model id |
| `GET /api/turns` | Last 5 turns, phones and emails redacted |
| `GET /api/stats` | Aggregates over the latest 50 turns, no text, no sender ids |
| `POST /api/brain` | Web tester, same pipeline as iMessage (`{ "text": "..." }`, optional `imageDataUrl`); 20 requests per 10 minutes per IP |
| `POST /api/linq/webhook` | Linq inbound messages |
| `GET /claim/:caseId` | Shareable claim card |
| `GET /api/packet?caseId=` | PDF packet |

## Repository layout

```
src/app/                 pages and API routes (webhook, brain, turns, stats, health, packet)
src/lib/nebius.ts        Nebius extraction, validation, follow-up questions
src/lib/statutory.ts     the rule engine, letters and follow-up plans
src/lib/plain.ts         the plain-English one-line summary
src/lib/luxor.ts         Luxor sandbox recomputation
src/lib/linq.ts          webhook verification, replies, redaction, hashed user ping
src/lib/store.ts         Upstash Redis store with an in-memory fallback
src/lib/pdf.ts           PDF packet
scripts/evidence/        bench-live, turn-stats, verify-live (keyless)
docs/evidence/           raw JSON behind the Measured table
docs/images/             screenshots from the live site
tests/                   unit tests and the end-to-end test
.github/workflows/ci.yml build, type-check, tests, daily live checks
```

## Docs

- [`docs/evidence/live-bench.json`](docs/evidence/live-bench.json): every benchmark run, with case ids, sandbox ids and timings
- [`docs/evidence/live-turns.json`](docs/evidence/live-turns.json): snapshot of `/api/stats`
- [`.env.example`](.env.example): every setting, with comments
