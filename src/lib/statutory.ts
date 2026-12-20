import crypto from "node:crypto";
import { getAirport, haversineKm } from "./airports";
import type { ExtractedClaim, LineItemBreakdown, StatutoryResult } from "./types";

const CURRENCY_SYMBOL: Record<"USD" | "EUR" | "GBP", string> = {
  USD: "$",
  EUR: "€",
  GBP: "£",
};

const EU_UK_CARRIERS = [
  "british airways",
  "ba",
  "virgin atlantic",
  "easyjet",
  "ryanair",
  "lufthansa",
  "air france",
  "klm",
  "iberia",
  "aer lingus",
  "vueling",
  "swiss",
  "tap",
  "sas",
  "finnair",
  "ita airways",
  "austrian",
  "wizz",
  "eurowings",
];

function addDays(isoDate: string, days: number): string {
  const base = Date.parse(isoDate);
  const d = Number.isNaN(base) ? new Date() : new Date(base);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

function formatMoney(amount: number, currency: "USD" | "EUR" | "GBP"): string {
  const sym = CURRENCY_SYMBOL[currency];
  return `${sym}${Math.round(amount).toLocaleString("en-US")}`;
}

function lookupPortal(category: ExtractedClaim["category"], carrier: string): { name: string; url: string } {
  const c = carrier.toLowerCase();
  if (category === "flight") {
    if (c.includes("british") || c === "ba") return { name: "British Airways Delay & Refund Portal", url: "https://www.britishairways.com/travel/feedbackclaims/public/en_gb" };
    if (c.includes("delta")) return { name: "Delta Air Lines Refunds & Claims", url: "https://www.delta.com/us/en/need-help/overview" };
    if (c.includes("united")) return { name: "United Airlines Customer Care & Refunds", url: "https://www.united.com/en/us/customercare" };
    if (c.includes("american") || c === "aa") return { name: "American Airlines Prefunds & Claims", url: "https://prefunds.aa.com/refunds/" };
    if (c.includes("lufthansa")) return { name: "Lufthansa Compensation Check", url: "https://www.lufthansa.com/de/en/compensation-in-the-event-of-flight-irregularities" };
    if (c.includes("air france")) return { name: "Air France Claims & Refunds", url: "https://wwws.airfrance.us/claim" };
    if (c.includes("ryanair")) return { name: "Ryanair EU261 Compensation Form", url: "https://onlineform.ryanair.com/ie/en/eu-261" };
    if (c.includes("easyjet")) return { name: "easyJet Compensation Claim", url: "https://www.easyjet.com/en/claim/EU261" };
    if (c.includes("southwest")) return { name: "Southwest Customer Support", url: "https://support.southwest.com/" };
    return { name: "US DOT Aviation Consumer Complaint Portal", url: "https://secure.dot.gov/air-travel-complaint" };
  }
  if (category === "package") {
    if (c.includes("ups")) return { name: "UPS File a Claim Portal", url: "https://www.ups.com/us/en/support/file-a-claim.page" };
    if (c.includes("fedex")) return { name: "FedEx Online Claims Portal", url: "https://www.fedex.com/en-us/customer-support/claims.html" };
    if (c.includes("usps")) return { name: "USPS Domestic & Insured Claims", url: "https://www.usps.com/help/claims.htm" };
    if (c.includes("dhl")) return { name: "DHL Express Claim Support", url: "https://www.dhl.com/us-en/home/customer-service.html" };
    if (c.includes("amazon")) return { name: "Amazon A-to-z Guarantee & Returns", url: "https://www.amazon.com/gp/help/customer/display.html?nodeId=GQ37ZCNECKWG6KY8" };
    return { name: "Carrier Claims & Chargeback Center", url: "https://consumer.ftc.gov/articles/what-do-if-youre-billed-things-you-never-got-or-you-get-unordered-products" };
  }
  return { name: "CFPB / FTC Billing Dispute & Junk Fee Portal", url: "https://reportfraud.ftc.gov/" };
}

function digestClaim(payload: Record<string, unknown>): string {
  return crypto.createHash("sha256").update(JSON.stringify(payload)).digest("hex").slice(0, 16);
}

const FLIGHT_PREFIX_CARRIERS: Record<string, string> = {
  BA: "British Airways",
  VS: "Virgin Atlantic",
  U2: "easyJet",
  EZY: "easyJet",
  FR: "Ryanair",
  LH: "Lufthansa",
  AF: "Air France",
  KL: "KLM",
  IB: "Iberia",
  EI: "Aer Lingus",
  VY: "Vueling",
  LX: "Swiss",
  TP: "TAP",
  SK: "SAS",
  AY: "Finnair",
  W6: "Wizz Air",
  EW: "Eurowings",
  AZ: "ITA Airways",
  OS: "Austrian",
  DL: "Delta",
  UA: "United",
  AA: "American Airlines",
  WN: "Southwest",
  B6: "JetBlue",
  AS: "Alaska",
};

function carrierFromFlightNumber(ref: string): string | undefined {
  const m = ref.toUpperCase().match(/^([A-Z]{3}|[A-Z0-9]{2})\d/);
  if (!m) return undefined;
  return FLIGHT_PREFIX_CARRIERS[m[1]] ?? FLIGHT_PREFIX_CARRIERS[m[1].slice(0, 2)];
}

function isEuUkCarrierName(carrier: string): boolean {
  const c = carrier.toLowerCase();
  return EU_UK_CARRIERS.some((k) => (k.length <= 3 ? new RegExp(`\\b${k}\\b`).test(c) : c.includes(k)));
}

/** Fills display gaps (carrier from flight number, reference placeholder). Idempotent. */
export function normalizeClaim(input: ExtractedClaim): ExtractedClaim {
  return {
    ...input,
    carrierOrMerchant:
      input.carrierOrMerchant ||
      (input.referenceNumber ? carrierFromFlightNumber(input.referenceNumber) : undefined) ||
      "the carrier",
    referenceNumber: input.referenceNumber || "(reference not provided)",
  };
}

export function evaluateClaim(input: ExtractedClaim): StatutoryResult {
  const claim = normalizeClaim(input);
  const incidentDate = /^\d{4}-\d{2}-\d{2}$/.test(claim.incidentDate)
    ? claim.incidentDate
    : new Date().toISOString().slice(0, 10);
  const portal = lookupPortal(claim.category, claim.carrierOrMerchant);
  const claimant = claim.claimantName?.trim() || "[Your Full Name]";

  if (claim.category === "flight") {
    const origin = getAirport(claim.originIata);
    const dest = getAirport(claim.destinationIata);
    const originRegion = origin?.region ?? claim.originRegionHint;
    const destRegion = dest?.region ?? claim.destinationRegionHint;
    const distanceKm =
      haversineKm(claim.originIata, claim.destinationIata) ??
      (claim.distanceKmHint ? Math.round(claim.distanceKmHint) : undefined);
    const delayHours = Math.max(0, Number(claim.delayHours ?? 0));
    const isEuUkCarrier = isEuUkCarrierName(claim.carrierOrMerchant);
    // Departure airport decides first; arrivals are covered only on UK/EU carriers
    const regime: "UK" | "EU" | null =
      originRegion === "UK"
        ? "UK"
        : originRegion === "EU"
          ? "EU"
          : destRegion === "EU" && isEuUkCarrier
            ? "EU"
            : destRegion === "UK" && isEuUkCarrier
              ? "UK"
              : null;
    const ukApplies = regime === "UK";
    const euApplies = regime === "EU";
    const weatherOnly = claim.causeCategory === "weather_atc";

    // Baggage under Montreal Convention
    if (claim.flightIssue === "baggage") {
      const cap = 2000;
      const stated = claim.disputedAmountUsd ?? claim.declaredValueUsd;
      const requested = stated && stated > 0 ? Math.min(stated, cap) : 0;
      const requestedText = requested ? formatMoney(requested, "USD") : "my receipted losses (up to approx. $2,000)";
      const deadline = addDays(incidentDate, 21);
      const breakdown: LineItemBreakdown[] = [
        { label: "Montreal Convention Baggage Liability (Art. 17/19/22)", amount: requested, currency: "USD", basis: "Up to 1,519 SDR (~$2,000) for verified essential replacements or damage" },
      ];
      const demandSubject = `Formal Baggage Compensation Claim - ${claim.carrierOrMerchant} ${claim.referenceNumber} (${incidentDate})`;
      const demandLetter = [
        `Date: ${new Date().toISOString().slice(0, 10)}`,
        `To: ${claim.carrierOrMerchant} Baggage & Customer Relations`,
        `Subject: ${demandSubject}`,
        ``,
        `Dear Claims Team,`,
        ``,
        `I am submitting a formal written claim under Articles 17, 19, and 22 of the Montreal Convention (and 14 CFR Part 259 for delayed checked-bag fee refund) regarding flight ${claim.referenceNumber} (${claim.originIata || "Origin"} -> ${claim.destinationIata || "Destination"}) on ${incidentDate}.`,
        ``,
        `Incident Summary: ${claim.summary}`,
        ``,
        `Under the updated Montreal Convention liability limit (1,519 SDR / approx. $2,000), I request reimbursement of ${requestedText} plus a full refund of any checked baggage fees paid.`,
        ``,
        `Please confirm receipt and issue payment to my original payment method within 14 calendar days.`,
        ``,
        `Sincerely,`,
        claimant,
      ].join("\n");

      const digest = digestClaim({ cat: "flight_bag", ref: claim.referenceNumber, requested, deadline });
      return {
        eligible: true,
        strength: "HIGH",
        jurisdiction: "Montreal Convention + US DOT 14 CFR Part 259",
        statuteTitle: "Montreal Convention Baggage Liability & DOT Bag Fee Refund",
        statuteCitation: "Montreal Convention Art. 19 & 22 (1,519 SDR cap); 14 CFR § 259.5",
        payoutAmount: requested,
        payoutCurrency: "USD",
        payoutDisplay: requested ? formatMoney(requested, "USD") : "Up to $2,000",
        secondaryRights: [
          "Mandatory refund of checked baggage fee if bag delayed >12h domestic or >15–30h international (US DOT)",
          "Reimbursement of reasonable interim essentials (toiletries, clothing) with receipts",
        ],
        distanceKm,
        filingDeadlineDate: deadline,
        filingWindowLabel: "7 days (damaged) / 21 days (delayed) written notice",
        portalName: portal.name,
        portalUrl: portal.url,
        breakdown,
        evidenceChecklist: [
          "Property Irregularity Report (PIR) reference from airport baggage desk",
          "Boarding pass and checked baggage claim tag",
          "Itemized receipts for interim essentials or damaged items",
        ],
        demandSubject,
        demandLetter,
        escalationLadder: [
          { day: "Day 1", title: "Submit Written Claim + PIR", action: `Upload packet via ${portal.name} before ${deadline}.` },
          { day: "Day 14", title: "DOT / National Enforcement Filing", action: "File formal complaint at secure.dot.gov/air-travel-complaint citing 14 CFR Part 259." },
          { day: "Day 21", title: "Credit Card Trip-Delay / Baggage Benefit", action: "Claim secondary coverage through the credit card used to book the ticket." },
        ],
        smsSummary: `ClaimShot: Claim ${requested ? formatMoney(requested, "USD") : "your receipted costs"} under Montreal Convention (cap ~$2,000) + bag-fee refund. File by ${deadline}. Portal & PDF packet ready.`,
        verificationDigest: digest,
      };
    }

    // EU261 or UK261 fixed statutory compensation
    if (euApplies || ukApplies) {
      const currency: "EUR" | "GBP" = ukApplies ? "GBP" : "EUR";
      const dist = distanceKm ?? 3600;
      let fixedAmount = 0;
      if (delayHours >= 3 || claim.flightIssue === "cancellation" || claim.flightIssue === "denied_boarding") {
        if (dist <= 1500) {
          fixedAmount = ukApplies ? 220 : 250;
        } else if (dist <= 3500 || (originRegion === "EU" && destRegion === "EU")) {
          fixedAmount = ukApplies ? 350 : 400;
        } else if (delayHours >= 3 && delayHours < 4 && claim.flightIssue === "delay") {
          fixedAmount = ukApplies ? 260 : 300; // Art. 7(2) 50% reduction for 3-4h >3500km
        } else {
          fixedAmount = ukApplies ? 520 : 600;
        }
      }

      const eligible = fixedAmount > 0 && !weatherOnly;
      const disruption =
        claim.flightIssue === "cancellation"
          ? "cancellation"
          : claim.flightIssue === "denied_boarding"
            ? "denied boarding"
            : `${delayHours}h delay`;
      const finalAmount = eligible ? fixedAmount : 0;
      const statuteName = ukApplies ? "UK261 Air Passenger Rights" : "EU261 Air Passenger Rights";
      const citation = ukApplies
        ? "UK Air Passenger Rights Regulations 2019 (retained EC 261/2004, Art. 7 & 9)"
        : "Regulation (EC) No 261/2004, Articles 5, 7 & 9";
      const deadline = addDays(incidentDate, ukApplies ? 365 * 6 : 365 * 3);

      const breakdown: LineItemBreakdown[] = [
        {
          label: `${statuteName} Statutory Compensation (${dist.toLocaleString()} km band)`,
          amount: finalAmount,
          currency,
          basis: weatherOnly
            ? "Extraordinary weather/ATC event exempts fixed cash compensation, but Right to Care (meals/hotel) still applies."
            : `${claim.flightIssue === "cancellation" ? "Cancellation" : claim.flightIssue === "denied_boarding" ? "Denied boarding" : `${delayHours}h arrival delay`} on ${claim.originIata || "origin"}→${claim.destinationIata || "dest"} qualifies under Article 7.`,
        },
      ];

      const demandSubject = `Formal ${ukApplies ? "UK261" : "EU261"} Statutory Compensation Claim - ${claim.carrierOrMerchant} ${claim.referenceNumber} (${incidentDate})`;
      const demandLetter = [
        `Date: ${new Date().toISOString().slice(0, 10)}`,
        `To: ${claim.carrierOrMerchant} Customer Relations / Legal Claims`,
        `Subject: ${demandSubject}`,
        ``,
        `Dear Customer Relations Team,`,
        ``,
        `I am writing to claim statutory compensation under ${citation} for flight ${claim.referenceNumber} (${claim.originIata || "Origin"} to ${claim.destinationIata || "Destination"}, great-circle distance ${dist.toLocaleString()} km) scheduled on ${incidentDate}.`,
        ``,
        `Facts: ${claim.summary}`,
        ``,
        eligible
          ? `${claim.flightIssue === "cancellation" ? "Because the flight was cancelled" : claim.flightIssue === "denied_boarding" ? "Because I was denied boarding" : `Because arrival was delayed by ${delayHours} hours`} without extraordinary circumstances, I am legally entitled to ${formatMoney(finalAmount, currency)} in direct bank/card payment - not a travel voucher.`
          : `Even if extraordinary circumstances are asserted, Article 9 Right to Care requires full reimbursement of reasonable meals, refreshments, and hotel/transfer receipts incurred during the delay.`,
        ``,
        `Please remit payment within 14 calendar days. If unresolved, I will escalate to the ${ukApplies ? "UK CAA / AviationADR" : "relevant National Enforcement Body (NEB)"} without further notice.`,
        ``,
        `Sincerely,`,
        claimant,
      ].join("\n");

      const digest = digestClaim({ cat: "eu_uk_261", ref: claim.referenceNumber, dist, delayHours, finalAmount, currency });
      return {
        eligible,
        strength: eligible ? "HIGH" : "DISPUTE_ONLY",
        jurisdiction: ukApplies ? "United Kingdom (UK261)" : "European Union / EEA (EU261)",
        statuteTitle: statuteName,
        statuteCitation: citation,
        payoutAmount: finalAmount,
        payoutCurrency: currency,
        payoutDisplay: eligible ? formatMoney(finalAmount, currency) : `${formatMoney(0, currency)} (Care Receipts Only)`,
        secondaryRights: [
          "Article 9 Right to Care: meals, refreshments, hotel stay & airport transfers regardless of weather",
          "Right to cash/bank transfer - you do NOT have to accept airline vouchers",
          "If delayed ≥5 hours, right to full ticket refund within 7 days if you choose not to travel",
        ],
        distanceKm: dist,
        filingDeadlineDate: deadline,
        filingWindowLabel: ukApplies ? "Up to 6 years (UK statutory limit)" : "2–3 years (EU member state limit)",
        portalName: portal.name,
        portalUrl: portal.url,
        breakdown,
        evidenceChecklist: [
          "Booking confirmation / PNR and boarding pass",
          "Screenshot of airline delay/cancellation SMS, email, or gate board showing actual arrival time",
          "Receipts for meals, hotel, or ground transport during the delay",
        ],
        demandSubject,
        demandLetter,
        escalationLadder: [
          { day: "Day 1", title: "File Direct Statutory Demand", action: `Submit this PDF packet via ${portal.name}. Reject voucher offers.` },
          { day: "Day 14", title: "Formal Deadlock Follow-Up", action: "Reply demanding written proof of extraordinary circumstances if denied." },
          { day: "Day 28", title: ukApplies ? "Escalate to AviationADR / CEDR" : "Escalate to National Enforcement Body", action: "Free binding ADR resolution with zero commission." },
        ],
        smsSummary: eligible
          ? `ClaimShot: Eligible for ${formatMoney(finalAmount, currency)} under ${ukApplies ? "UK261" : "EU261"} (${dist.toLocaleString()} km, ${disruption}). Reject vouchers-cash is legally required.`
          : `ClaimShot: Weather/ATC exempts fixed cash under ${ukApplies ? "UK261" : "EU261"}, but airline MUST reimburse meals & hotel under Art. 9 Right to Care.`,
        verificationDigest: digest,
      };
    }

    // Neither EU261/UK261 nor a US route: no fixed statutory compensation scheme
    if (originRegion !== "US" && destRegion !== "US") {
      const deadline = addDays(incidentDate, 365 * 2);
      const demandSubject = `Delay Damages Claim (Montreal Convention Art. 19) - ${claim.carrierOrMerchant} ${claim.referenceNumber}`;
      const demandLetter = [
        `Date: ${new Date().toISOString().slice(0, 10)}`,
        `To: ${claim.carrierOrMerchant} Customer Relations`,
        `Subject: ${demandSubject}`,
        ``,
        `Dear Customer Relations Team,`,
        ``,
        `I am claiming reimbursement of the documented costs caused by the disruption of flight ${claim.referenceNumber} on ${incidentDate}, under Article 19 of the Montreal Convention (carrier liability for damage occasioned by delay).`,
        ``,
        `Facts: ${claim.summary}`,
        ``,
        `Receipts for meals, accommodation and onward transport are attached. Please confirm reimbursement to my original payment method within 14 calendar days.`,
        ``,
        `Sincerely,`,
        claimant,
      ].join("\n");
      return {
        eligible: false,
        strength: "DISPUTE_ONLY",
        jurisdiction: "International (Montreal Convention)",
        statuteTitle: "Montreal Convention Delay Damages",
        statuteCitation: "Montreal Convention Art. 19 & 22 (proven damages, up to 5,346 SDR)",
        payoutAmount: 0,
        payoutCurrency: "USD",
        payoutDisplay: "Proven costs only",
        secondaryRights: [
          "No fixed cash compensation applies to this route; claim your actual, receipted costs",
          "Check the airline's conditions of carriage and your card's trip-delay cover",
        ],
        distanceKm,
        filingDeadlineDate: deadline,
        filingWindowLabel: "2 years (Montreal Convention Art. 35)",
        portalName: portal.name,
        portalUrl: portal.url,
        breakdown: [
          {
            label: "Montreal Convention Art. 19 delay damages",
            amount: 0,
            currency: "USD",
            basis: "Route is outside EU261, UK261 and US DOT scope; only documented losses are recoverable.",
          },
        ],
        evidenceChecklist: ["Boarding pass and booking confirmation", "Receipts for meals, hotel and transport during the delay"],
        demandSubject,
        demandLetter,
        escalationLadder: [
          { day: "Day 1", title: "Send receipted claim", action: `Submit via ${portal.name} with receipts attached.` },
          { day: "Day 21", title: "Card trip-delay benefit", action: "Claim through the card used to book if the airline refuses." },
        ],
        smsSummary: `ClaimShot: This route is outside EU261, UK261 and US DOT, so no fixed payout applies. You can still claim receipted costs under Montreal Convention Art. 19.`,
        verificationDigest: digestClaim({ cat: "montreal_delay", ref: claim.referenceNumber, incidentDate }),
      };
    }

    // US DOT Automatic Cash Refund / Involuntary Denied Boarding
    const ticketUsd = claim.ticketPriceUsd && claim.ticketPriceUsd > 0 ? claim.ticketPriceUsd : 0;
    const isIntl = originRegion !== destRegion;
    const thresholdHours = isIntl ? 6 : 3;
    const isBumped = claim.flightIssue === "denied_boarding";
    const eligible = isBumped || claim.flightIssue === "cancellation" || delayHours >= thresholdHours;
    const payoutAmount = isBumped ? (ticketUsd ? Math.min(ticketUsd * 4, 1550) : 1550) : eligible ? ticketUsd : 0;
    const amountText = isBumped
      ? ticketUsd
        ? formatMoney(payoutAmount, "USD")
        : "up to $1,550"
      : ticketUsd
        ? formatMoney(payoutAmount, "USD")
        : "the full fare";
    const deadline = addDays(incidentDate, 180);

    const breakdown: LineItemBreakdown[] = [
      {
        label: isBumped ? "US DOT Involuntary Denied Boarding (400% cap $1,550)" : "US DOT Mandatory Automatic Cash Refund",
        amount: payoutAmount,
        currency: "USD",
        basis: isBumped
          ? "14 CFR Part 250 requires cash/check compensation up to 400% of one-way fare (max $1,550)."
          : `14 CFR Part 259 mandates automatic cash refund within 7 business days (credit card) for ≥${thresholdHours}h ${isIntl ? "international" : "domestic"} significant delay or cancellation if you decline rebooking.`,
      },
    ];

    const demandSubject = `Formal US DOT ${isBumped ? "Denied Boarding" : "Automatic Cash Refund"} Demand - ${claim.carrierOrMerchant} ${claim.referenceNumber}`;
    const demandLetter = [
      `Date: ${new Date().toISOString().slice(0, 10)}`,
      `To: ${claim.carrierOrMerchant} Refunds & DOT Compliance`,
      `Subject: ${demandSubject}`,
      ``,
      `Dear Refunds & Compliance Team,`,
      ``,
      `Under the US Department of Transportation Final Rule on Refunds and Other Consumer Protections (14 CFR Part 259${isBumped ? " & Part 250" : ""}), I am requesting immediate cash reimbursement of ${amountText} for flight ${claim.referenceNumber} on ${incidentDate}.`,
      ``,
      `Facts: ${claim.summary}`,
      ``,
      `I decline any travel credit or voucher and request direct refund to my original payment method within the mandatory 7-business-day statutory window (20 calendar days for cash/check).`,
      ``,
      `If not processed promptly, I will file a formal enforcement complaint with the US DOT Office of Aviation Consumer Protection.`,
      ``,
      `Sincerely,`,
      claimant,
    ].join("\n");

    const digest = digestClaim({ cat: "us_dot", ref: claim.referenceNumber, delayHours, payoutAmount });
    return {
      eligible,
      strength: eligible ? "HIGH" : "MEDIUM",
      jurisdiction: "United States (US DOT)",
      statuteTitle: isBumped ? "US DOT Involuntary Denied Boarding Rule" : "US DOT Automatic Cash Refund Rule",
      statuteCitation: isBumped ? "14 CFR Part 250 (Oversales)" : "14 CFR Part 259 (2024 DOT Automatic Refund Final Rule)",
      payoutAmount,
      payoutCurrency: "USD",
      payoutDisplay: eligible ? (payoutAmount ? formatMoney(payoutAmount, "USD") : isBumped ? "Up to $1,550" : "Full fare refund") : "$0 (Under DOT Threshold)",
      secondaryRights: [
        "Refund MUST be returned to original payment method within 7 business days (credit card)",
        "Check airline DOT Dashboard commitment for meal vouchers & hotel on controllable delays",
        "Credit card Trip Delay Insurance typically covers $300–$500 for 6h+ or overnight delays",
      ],
      distanceKm,
      filingDeadlineDate: deadline,
      filingWindowLabel: "File immediately (7 business days statutory refund clock)",
      portalName: portal.name,
      portalUrl: portal.url,
      breakdown,
      evidenceChecklist: [
        "Ticket receipt showing original fare and payment method",
        "Airline cancellation or significant delay notification screenshot",
        "Confirmation that you declined alternative rebooking (for full cash refund)",
      ],
      demandSubject,
      demandLetter,
      escalationLadder: [
        { day: "Day 1", title: "Submit DOT Refund Demand", action: `File via ${portal.name} and explicitly decline vouchers.` },
        { day: "Day 8", title: "File Official US DOT Complaint", action: "Submit at secure.dot.gov/air-travel-complaint (airlines must legally respond within 60 days)." },
        { day: "Day 14", title: "Credit Card Chargeback (Services Not Rendered)", action: "Dispute the charge with your card issuer attaching this PDF packet." },
      ],
      smsSummary: eligible
        ? `ClaimShot: Eligible for ${amountText} under US DOT 14 CFR Part ${isBumped ? "250" : "259"} (mandatory cash refund in 7 biz days-decline vouchers). PDF packet ready.`
        : `ClaimShot: ${delayHours}h delay is below US DOT's ${thresholdHours}h auto-refund threshold, but check airline meal/hotel commitments & card trip-delay coverage.`,
      verificationDigest: digest,
    };
  }

  if (claim.category === "package") {
    const carrierLower = claim.carrierOrMerchant.toLowerCase();
    const declared = Math.max(0, Number(claim.declaredValueUsd ?? 0));
    const shipping = Math.max(0, Number(claim.shippingCostUsd ?? 0));
    const standardFloor = carrierLower.includes("usps") && claim.serviceLevel === "priority" ? 100 : 100;
    const isLateExpress = claim.packageIssue === "late_express";
    const payoutAmount = isLateExpress ? shipping : Math.min(declared, Math.max(standardFloor, declared > 100 ? standardFloor : declared)) + shipping;
    const windowDays = carrierLower.includes("fedex") ? 21 : 60;
    const deadline = addDays(incidentDate, windowDays);

    const breakdown: LineItemBreakdown[] = isLateExpress
      ? [{ label: "Express Money-Back Guarantee (GSR) Shipping Refund", amount: shipping, currency: "USD", basis: "Full refund of guaranteed express postage when delivery misses committed window." }]
      : [
          { label: "Carrier Standard Liability Coverage", amount: Math.min(declared, standardFloor), currency: "USD", basis: `Automatic $${standardFloor} carrier coverage (higher if declared value purchased; merchant must replace/refund full $${declared} order).` },
          { label: "Shipping Charges Refund", amount: shipping, currency: "USD", basis: "Refundable alongside approved damage/loss claim." },
        ];

    const demandSubject = `Formal ${claim.packageIssue === "lost" ? "Lost" : claim.packageIssue === "late_express" ? "Service Failure" : "Damaged"} Package Claim - ${claim.carrierOrMerchant} ${claim.referenceNumber}`;
    const demandLetter = [
      `Date: ${new Date().toISOString().slice(0, 10)}`,
      `To: ${claim.carrierOrMerchant} Claims Department & Merchant Support`,
      `Subject: ${demandSubject}`,
      ``,
      `Dear Claims Team,`,
      ``,
      `I am submitting a formal claim for tracking/order reference ${claim.referenceNumber} dated ${incidentDate}.`,
      ``,
      `Incident Summary: ${claim.summary}`,
      ``,
      `Per carrier tariff liability terms and FTC Mail, Internet, or Telephone Order Merchandise Rule (16 CFR Part 435), I request reimbursement of ${formatMoney(payoutAmount, "USD")} (or full replacement of the $${declared} order value). All packaging and photographic evidence have been preserved for inspection.`,
      ``,
      `Please confirm claim issuance within 10 business days.`,
      ``,
      `Sincerely,`,
      claimant,
    ].join("\n");

    const digest = digestClaim({ cat: "package", ref: claim.referenceNumber, payoutAmount, deadline });
    return {
      eligible: true,
      strength: "HIGH",
      jurisdiction: "Carrier Tariff + FTC 16 CFR Part 435",
      statuteTitle: isLateExpress ? "Carrier Service Guarantee (GSR) Refund" : "Carrier Damage/Loss Liability & FTC Merchandise Rule",
      statuteCitation: "Carrier Tariff Terms; FTC 16 CFR Part 435; FCBA Chargeback Protection",
      payoutAmount,
      payoutCurrency: "USD",
      payoutDisplay: formatMoney(payoutAmount, "USD"),
      secondaryRights: [
        `If item value ($${declared}) exceeds $${standardFloor} carrier floor, the MERCHANT is legally responsible for full replacement/refund`,
        "Keep the outer shipping box and internal cushioning until the claim is settled",
        "Credit card Purchase Protection covers damaged/stolen goods for 90–120 days on most Visa/Amex/Mastercard accounts",
      ],
      filingDeadlineDate: deadline,
      filingWindowLabel: `${windowDays} days from delivery/ship date`,
      portalName: portal.name,
      portalUrl: portal.url,
      breakdown,
      evidenceChecklist: [
        "Photo of damaged item clearly showing the defect",
        "Photo of outer shipping box with readable tracking label",
        "Photo of inner packing material / cushioning",
        "Order confirmation invoice showing exact item value and shipping paid",
      ],
      demandSubject,
      demandLetter,
      escalationLadder: [
        { day: "Day 1", title: "File Carrier Claim + Notify Merchant", action: `Submit photos via ${portal.name} before ${deadline} and message the seller.` },
        { day: "Day 7", title: "Merchant Replacement Demand (FTC Rule)", action: "If carrier stalls, demand full refund from merchant citing 16 CFR Part 435." },
        { day: "Day 14", title: "Credit Card Dispute (Reason 13.3 Damaged)", action: "File chargeback with card issuer attaching this PDF Evidence Packet." },
      ],
      smsSummary: `ClaimShot: Eligible for ${formatMoney(payoutAmount, "USD")} carrier refund (full $${declared} via merchant if higher). File by ${deadline}. Keep the box & photos!`,
      verificationDigest: digest,
    };
  }

  // Junk Fee / Billing Overcharge
  const amount = Math.max(0, Number(claim.disputedAmountUsd ?? 0));
  const currency = claim.currency ?? "USD";
  const deadline = addDays(incidentDate, 60);
  const breakdown: LineItemBreakdown[] = [
    {
      label: "Disputed Undisclosed / Erroneous Charge",
      amount,
      currency,
      basis: "Contesting undisclosed junk fee, unauthorized renewal, or billing error under FCBA 15 U.S.C. § 1666 & FTC Section 5.",
    },
  ];

  const demandSubject = `Formal Billing Error & Junk-Fee Refund Notice - ${claim.carrierOrMerchant} (${claim.referenceNumber})`;
  const demandLetter = [
    `Date: ${new Date().toISOString().slice(0, 10)}`,
    `To: ${claim.carrierOrMerchant} Billing & Disputes Department`,
    `Subject: ${demandSubject}`,
    ``,
    `Dear Billing Department,`,
    ``,
    `I am formally disputing a charge of ${formatMoney(amount, currency)} on account/invoice ${claim.referenceNumber} dated ${incidentDate}.`,
    ``,
    `Basis of Dispute: ${claim.summary}`,
    ``,
    `This fee was not clearly and conspicuously disclosed prior to checkout or was billed in error in violation of FTC Section 5 (15 U.S.C. § 45) and applicable billing rules. Please reverse the full ${formatMoney(amount, currency)} charge to my original payment method within 7 business days.`,
    ``,
    `If unresolved, I will submit a formal written billing-error dispute with my card issuer under the Fair Credit Billing Act (15 U.S.C. § 1666) within the 60-day statutory window.`,
    ``,
    `Sincerely,`,
    claimant,
  ].join("\n");

  const digest = digestClaim({ cat: "junk_fee", ref: claim.referenceNumber, amount, deadline });
  return {
    eligible: true,
    strength: "HIGH",
    jurisdiction: "US Federal (FTC Section 5 + FCBA)",
    statuteTitle: "Fair Credit Billing Act & FTC Unfair/Deceptive Fee Protections",
    statuteCitation: "15 U.S.C. § 1666 (FCBA 60-Day Dispute Window); 15 U.S.C. § 45 (FTC Act § 5)",
    payoutAmount: amount,
    payoutCurrency: currency,
    payoutDisplay: formatMoney(amount, currency),
    secondaryRights: [
      "Card issuer must investigate written FCBA billing errors and pause interest on the disputed amount",
      "Visa Reason Code 13.2 (Cancelled Recurring) / 13.5 (Misrepresentation) / 13.7 (Cancelled Merchandise)",
      "Hotels & ISPs reverse >70% of undisclosed fees on first written escalation citing FCBA",
    ],
    filingDeadlineDate: deadline,
    filingWindowLabel: "60 days from statement date (FCBA statutory window)",
    portalName: portal.name,
    portalUrl: portal.url,
    breakdown,
    evidenceChecklist: [
      "Screenshot of original checkout/booking summary showing total price without the surprise fee",
      "Statement or invoice line item showing the disputed charge",
      "Cancellation confirmation email (if contesting an auto-renewal)",
    ],
    demandSubject,
    demandLetter,
    escalationLadder: [
      { day: "Day 1", title: "Send Written Billing-Error Notice", action: "Email/chat merchant support with the generated demand letter." },
      { day: "Day 7", title: "File Card Issuer FCBA Dispute", action: `Submit dispute before ${deadline} attaching this PDF packet.` },
      { day: "Day 14", title: "FTC / State AG Complaint", action: "Log deceptive fee report at reportfraud.ftc.gov (merchants receive formal notices)." },
    ],
    smsSummary: `ClaimShot: Strong FCBA dispute for ${formatMoney(amount, currency)} against ${claim.carrierOrMerchant}. Send written notice now; 60-day card dispute deadline is ${deadline}.`,
    verificationDigest: digest,
  };
}
