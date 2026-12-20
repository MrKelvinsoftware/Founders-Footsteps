"use client";

import CmsPage from "@/components/CmsPage";

const fallback = {
  title: "Frequently Asked Questions",
  subtitle: "Information about ordering, enquiries and customer support.",
  sections: [
    { heading: "How do I place a marketplace order?", body: "Browse products that are currently published and available, add them to your cart, and follow the secure checkout steps. Product availability and final delivery charges are confirmed during checkout." },
    { heading: "Who sells products on the marketplace?", body: "Founders & Footsteps is the sole seller. The catalogue is managed by the authorised administrator." },
    { heading: "Which payment methods are available?", body: "Available payment methods are shown by the secure payment provider during checkout. Do not send payment to personal accounts or share your card details with anyone." },
    { heading: "How do I enquire about a service?", body: "Visit the relevant service page and submit an enquiry. Our team will review the details and contact you to discuss availability, scope and pricing." },
    { heading: "How can I track an order?", body: "Use the tracking reference provided in your order confirmation. Tracking information is updated when the order status is changed by the team." },
    { heading: "How do I contact support?", body: "Use the contact details currently published on our Contact page. We will respond during our stated business hours." },
  ],
};


export default function FaqPage() {
  return <CmsPage slug="faq" fallback={fallback} />;
}
