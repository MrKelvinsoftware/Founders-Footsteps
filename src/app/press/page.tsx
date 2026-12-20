"use client";

import CmsPage from "@/components/CmsPage";

const fallback = {
  title: "Press & News",
  subtitle: "Company announcements and media information.",
  sections: [
    { heading: "Company information", body: "Founders & Footsteps is developing a Ghana-focused group of business services and an online marketplace. Information about individual services will be published as each service is prepared for launch." },
    { heading: "Media enquiries", body: "For media enquiries, please use the contact details published on our Contact page." },
  ],
};

export default function PressPage() {
  return <CmsPage slug="press" fallback={fallback} />;
}
