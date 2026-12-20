"use client";

import CmsPage from "@/components/CmsPage";

const fallback = {
  title: "Returns & Refunds Information",
  subtitle: "Please contact the team before sending an item back. The applicable terms will be confirmed for your order.",
  sections: [
    { heading: "Requesting a return", body: "Contact the team using the details on our Contact page and provide your order reference, the item and the reason for the request. Do not send an item back before receiving return instructions." },
    { heading: "Eligibility and condition", body: "Return eligibility depends on the product type, condition, applicable law and the terms communicated for the purchase. Any exclusions will be explained before a return is approved." },
    { heading: "Refunds", body: "Where a refund is approved, it will be initiated through the original payment provider where supported. Processing times depend on the provider and issuing bank; we will share the available status information." },
    { heading: "Service bookings", body: "Cancellation, rescheduling and any applicable fees will be confirmed in the written terms for the specific service before payment or confirmation." },
  ],
};


export default function ReturnsPage() {
  return <CmsPage slug="returns" fallback={fallback} />;
}
