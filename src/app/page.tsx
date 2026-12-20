import ClaimShotApp from "@/components/ClaimShotApp";

export default function HomePage() {
  const linqPhoneE164 = process.env.NEXT_PUBLIC_LINQ_PHONE_E164 || "";
  const stripePaymentLink = process.env.NEXT_PUBLIC_STRIPE_PAYMENT_LINK || "";
  return <ClaimShotApp linqPhoneE164={linqPhoneE164} stripePaymentLink={stripePaymentLink} />;
}
