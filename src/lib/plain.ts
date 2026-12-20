import type { ClaimRecord } from "./types";

/** "2027-01-10" -> "10 Jan 2027". Leaves anything else untouched. */
export function friendlyDate(iso: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!m) return iso;
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const month = months[Number(m[2]) - 1];
  return month ? `${Number(m[3])} ${month} ${m[1]}` : iso;
}

function who(name: string | undefined, fallback: string): string {
  const trimmed = (name ?? "").trim();
  return trimmed && !/^unknown/i.test(trimmed) ? trimmed : fallback;
}

/**
 * One sentence, in everyday English, saying what the person can get and the one thing to do next.
 * Built only from facts the engine already computed, so it never adds a new amount.
 */
export function plainSummary(record: ClaimRecord): string {
  const { extracted: c, statutory: s } = record;
  const by = friendlyDate(s.filingDeadlineDate);
  const hasAmount = s.payoutAmount > 0;
  const jur = `${s.jurisdiction} ${s.statuteTitle}`;

  if (c.category === "flight") {
    const airline = who(c.carrierOrMerchant, "The airline");

    if (c.flightIssue === "baggage") {
      return hasAmount
        ? `${airline} should pay you back ${s.payoutDisplay} for your bag and what was in it. Send the claim by ${by}.`
        : `${airline} should pay you back for your bag and what was in it, up to about $2,000 if you have receipts. Send the claim by ${by}.`;
    }

    const what =
      c.flightIssue === "cancellation"
        ? "your flight was cancelled"
        : c.flightIssue === "denied_boarding"
          ? "you were bumped from your flight"
          : typeof c.delayHours === "number" && c.delayHours > 0
            ? `your flight arrived ${c.delayHours} hours late`
            : "your flight went wrong";

    if (/EU261|UK261/.test(jur)) {
      return s.eligible
        ? `${airline} owes you ${s.payoutDisplay} in cash because ${what}. Send the letter by ${by} and say no to vouchers.`
        : `There is no cash payout here, but ${airline} still has to pay back your meals, hotel and travel if you kept the receipts.`;
    }

    if (/US DOT/.test(jur)) {
      if (!s.eligible) {
        return `This delay is too short for an automatic US refund. You can still ask ${airline} for help or use your card's travel cover.`;
      }
      const money = hasAmount
        ? s.payoutDisplay
        : c.flightIssue === "denied_boarding"
          ? "up to $1,550"
          : "the full price of your ticket";
      return `${airline} must give you ${money} back in cash, not a voucher, because ${what}. Ask for it by ${by}.`;
    }

    return `No fixed payout applies to this route, but ${airline} must pay back what the delay cost you if you have receipts. Claim by ${by}.`;
  }

  if (c.category === "package") {
    const carrier = who(c.carrierOrMerchant, "The delivery company");
    const what =
      c.packageIssue === "lost" ? "lost parcel" : c.packageIssue === "late_express" ? "late express delivery" : "damaged parcel";
    return hasAmount
      ? `${carrier} should pay you ${s.payoutDisplay} for your ${what}, or the seller must refund you. Claim by ${by} and keep the box and photos.`
      : `${carrier} or the seller should refund your ${what}. Claim by ${by} and keep the box and photos.`;
  }

  const merchant = who(c.carrierOrMerchant, "the company");
  const amount = hasAmount ? s.payoutDisplay : "the extra charge";
  return `You can ask ${merchant} to give back ${amount}. If they say no, your card company can reverse it if you dispute it by ${by}.`;
}
