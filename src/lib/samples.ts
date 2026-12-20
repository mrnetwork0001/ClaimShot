import type { ClaimCategory } from "@/lib/types";

export interface SampleCase {
  id: string;
  label: string;
  sublabel: string;
  badge: string;
  category: ClaimCategory;
  text: string;
}

export const SAMPLE_CASES: SampleCase[] = [
  {
    id: "ba-uk261",
    label: "BA117 LHR → JFK",
    sublabel: "4.5h delay · crew scheduling",
    badge: "UK261 · £520",
    category: "flight",
    text: "British Airways flight BA117 from LHR to JFK on 2026-12-19 was delayed 4.5 hours due to crew scheduling. Ticket cost $780. Airline offered a $100 voucher at the gate.",
  },
  {
    id: "dl-usdot",
    label: "DL402 JFK → LAX",
    sublabel: "4h delay · declined rebooking",
    badge: "US DOT · $510",
    category: "flight",
    text: "Delta flight DL402 from JFK to LAX on 2026-12-18 was delayed 4 hours and I declined the rebooking. Ticket cost $510.",
  },
  {
    id: "ups-crushed",
    label: "Crushed UPS parcel",
    sublabel: "Espresso machine · 1Z999…6784",
    badge: "Carrier + FTC · $124",
    category: "package",
    text: "UPS delivered my holiday espresso machine box completely crushed and leaking on 2026-12-18. Tracking 1Z999AA10123456784. Item value $240 plus $24 shipping.",
  },
  {
    id: "hotel-junk-fee",
    label: "Surprise resort fee",
    sublabel: "Grand Plaza · INV-2026-8841",
    badge: "FCBA · $148",
    category: "junk_fee",
    text: "Grand Plaza Hotel added an undisclosed $148 destination resort fee at checkout on invoice INV-2026-8841 dated 2026-12-17. It was never shown in the booking total.",
  },
  {
    id: "lh-eu261",
    label: "LH400 FRA → JFK",
    sublabel: "Cancelled · declined rebooking",
    badge: "EU261 · €600",
    category: "flight",
    text: "Lufthansa flight LH400 from FRA to JFK on 2026-12-19 was cancelled and I declined the rebooking. Ticket cost $620.",
  },
  {
    id: "ba-lost-bag",
    label: "Lost checked bag",
    sublabel: "BA117 · $450 essentials",
    badge: "Montreal · $450",
    category: "flight",
    text: "British Airways lost my checked suitcase on flight BA117 from LHR to JFK on 2026-12-18. I spent $450 on essentials and the bag has not arrived after 3 days.",
  },
];
