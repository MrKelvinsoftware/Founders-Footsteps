"use client";

import { useEffect, useState, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  FileText,
  Save,
  Plus,
  Trash2,
  Check,
  ChevronRight,
  X,
  Pencil,
  HelpCircle,
  Briefcase,
  Newspaper,
  RotateCcw,
  BookOpen,
  Shield,
  Scale,
  Home,
  Car,
  Utensils,
  Scissors,
  Truck,
  Wrench,
  Users,
  Building2,
  Plane,
  Palette,
  Image as ImageLucide,
  ChevronUp,
  ChevronDown as ChevronDownIcon,
} from "lucide-react";
import ImageUpload from "@/components/ImageUpload";

/* ─── Types ─── */
type CmsSection = { heading: string; body: string; image?: string; key?: string };
type CmsData = {
  title: string;
  subtitle?: string;
  heroImage?: string;
  sections: CmsSection[];
};
type PageDef = {
  slug: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  color: string;
  defaultData: CmsData;
};

/* ─── Default content for every CMS-managed page ─── */
const pages: PageDef[] = [
  {
    slug: "homepage-content",
    label: "Homepage Content",
    icon: Home,
    color: "#087A45",
    defaultData: {
      title: "A group of businesses.\nOne growing vision.",
      subtitle: "Founders & Footsteps Group brings businesses together under one parent brand. Explore our Marketplace today, with Victory Events and more businesses joining the Group over time.",
      heroImage: "https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?w=1920&q=80",
      sections: [
        { key: "mission-heading", heading: "Mission heading", body: "A group built to make everyday needs easier to access." },
        { key: "mission-copy", heading: "Mission copy", body: "Founders & Footsteps is the parent group bringing distinct businesses together. Our Marketplace is the first public-facing service, with Victory Events and additional businesses planned as the Group grows." },
        { key: "businesses-heading", heading: "Businesses heading", body: "A Growing Group of Businesses" },
        { key: "businesses-copy", heading: "Businesses copy", body: "Explore the Marketplace today. Other businesses will be introduced as they are ready to serve customers." },
        { key: "how-it-works-heading", heading: "How it works heading", body: "How it works" },
        { key: "how-it-works-copy", heading: "How it works copy", body: "Browse the catalogue, choose your items and follow the checkout steps to place an order." },
        { key: "group-story-heading", heading: "Group story heading", body: "A growing group of businesses." },
        { key: "group-story-copy", heading: "Group story copy", body: "Founders & Footsteps Group is building a portfolio of businesses. Start with our Marketplace, with more services to be introduced in stages." },
        { key: "why-choose-us-heading", heading: "Why choose us heading", body: "Why Explore Founders & Footsteps" },
        { key: "why-choose-us-copy", heading: "Why choose us copy", body: "A clear, customer-focused approach across every business we launch." },
        { key: "contact-heading", heading: "Contact heading", body: "Ready to get started?" },
        { key: "contact-copy", heading: "Contact copy", body: "Contact the team through our published channels." },
      ],
    },
  },
  {
    slug: "about",
    label: "About Us",
    icon: Building2,
    color: "#0ea5e9",
    defaultData: {
      title: "About Founders & Footsteps",
      subtitle: "A growing parent group bringing businesses together under one name.",
      heroImage: "https://images.unsplash.com/photo-1522071820081-009f0129c71c?w=1920&q=80",
      sections: [
        { heading: "Our Story", body: "Founders & Footsteps is a parent business group being developed to bring different businesses and services together under one corporate identity. The Marketplace is the Group’s first public-facing launch. Victory Events is part of the Group, with additional businesses planned as the organisation grows." },
        { heading: "Our Vision", body: "To build a strong, diversified group of businesses with clear identities, useful services and a consistent commitment to customers." },
        { heading: "Customer First", body: "Every decision we make starts with our customers' needs and satisfaction. We listen, we adapt, and we deliver." },
        { heading: "Innovation", body: "We continuously evolve our platform to deliver cutting-edge solutions that make your life easier." },
        { heading: "Integrity", body: "Transparency and honesty form the foundation of all our relationships. No hidden fees, no surprises." },
      ],
    },
  },
  {
    slug: "team",
    label: "Leadership Team",
    icon: Users,
    color: "#8b5cf6",
    defaultData: {
      title: "Group Leadership",
      subtitle: "Leadership information published by Founders & Footsteps Group.",
      sections: [
        { heading: "Group Founder", body: "Role: Founder\nBio: Leads the development of Founders & Footsteps Group and its growing portfolio of businesses." },
      ],
    },
  },
  {
    slug: "stats",
    label: "Company Stats",
    icon: FileText,
    color: "#f59e0b",
    defaultData: {
      title: "Company Statistics",
      subtitle: "Update these figures to reflect actual business performance.",
      sections: [
        { heading: "01", body: "Marketplace launched first" },
        { heading: "02", body: "Victory Events is part of the Group" },
        { heading: "Growing", body: "Business portfolio" },
        { heading: "Ghana", body: "Home market" },
      ],
    },
  },
  {
    slug: "faq",
    label: "FAQ",
    icon: HelpCircle,
    color: "#2563eb",
    defaultData: {
      title: "Frequently Asked Questions",
      subtitle: "Quick answers about our services, payments, and policies.",
      sections: [
        { heading: "How do I place an order?", body: "Browse the Marketplace, open a product to review its details, add it to your cart and follow the checkout steps. Available payment methods are shown during checkout." },
        { heading: "Where do you deliver?", body: "Delivery coverage and charges depend on the product and destination. Please check the product information or contact the Marketplace team before placing an order." },
        { heading: "What currency are prices shown in?", body: "Marketplace catalogue prices are displayed in Ghana Cedis (GH₵), unless a product page states otherwise." },
        { heading: "How do I access other Group businesses?", body: "The Marketplace is the first public launch. Other businesses, including Victory Events, will be made available as they are prepared for launch." },
        { heading: "Can I cancel an order?", body: "Please contact the Marketplace team as soon as possible with your order reference. Cancellation eligibility depends on the order’s fulfilment status and the terms shown at purchase." },
        { heading: "How can I contact the team?", body: "Use the contact details and enquiry channels published on the Founders & Footsteps website." },
        { heading: "Are all Group services available now?", body: "No. The Marketplace is the first service being opened to the public. Other businesses will be introduced as they are ready." },
      ],
    },
  },
  {
    slug: "careers",
    label: "Careers",
    icon: Briefcase,
    color: "#059669",
    defaultData: {
      title: "Careers at Founders & Footsteps",
      subtitle: "Information about opportunities with Founders & Footsteps Group.",
      sections: [
        { heading: "Opportunities", body: "Career opportunities will be published here when positions are officially available. Please check this page for updates." },
      ],
    },
  },
  {
    slug: "press",
    label: "Press & News",
    icon: Newspaper,
    color: "#7c3aed",
    defaultData: {
      title: "Press & News",
      subtitle: "The latest from Founders & Footsteps.",
      sections: [
        { heading: "Founders & Footsteps Group Introduces Its Marketplace", body: "Founders & Footsteps Group is developing a portfolio of businesses under one parent brand. The Marketplace is the Group’s first public-facing launch. Victory Events is also part of the Group, with further business announcements to follow as each service is prepared for launch.\n\nFor enquiries, please use the contact details published on this website." },
        { heading: "Media Kit", body: "Download our brand assets, logos, and press materials by contacting support@foundersfootsteps.com." },
      ],
    },
  },
  {
    slug: "returns",
    label: "Returns & Refunds",
    icon: RotateCcw,
    color: "#d97706",
    defaultData: {
      title: "Returns & Refunds Policy",
      subtitle: "Your satisfaction is our priority.",
      sections: [
        { heading: "Return Eligibility", body: "Return eligibility and any applicable time limits depend on the item and the terms confirmed at purchase. Contact the Marketplace team with your order reference before sending an item back." },
        { heading: "Item-Specific Terms", body: "Some items may have special return conditions. Review the product information and order terms before completing your purchase." },
        { heading: "How to Request a Return", body: "Contact the team using the published contact details and provide your order reference, the item and the reason for your request. The team will confirm the next steps." },
        { heading: "Refunds", body: "Any approved refund method and expected processing time will be confirmed by the Marketplace team for the specific order." },
        { heading: "Other Group Services", body: "Service-specific cancellation terms will be published when each business is launched." },
      ],
    },
  },
  {
    slug: "help",
    label: "Help Centre",
    icon: BookOpen,
    color: "#0891b2",
    defaultData: {
      title: "Help Centre",
      subtitle: "How can we help you today?",
      sections: [
        { heading: "Getting Started", body: "Create a free account to access all services. Browse our marketplace, book services, or request quotes — everything is accessible from the homepage." },
        { heading: "Placing an Order", body: "Add items to your cart, proceed to checkout, and pay via Mobile Money, Visa, Mastercard, or bank transfer. Orders are confirmed instantly." },
        { heading: "Booking a Service", body: "Visit any service page (Construction, Events, Travel, Salon, etc.), fill out the request form, and our team will follow up within 24 hours with a detailed quote." },
        { heading: "Tracking Your Order", body: "You'll receive email confirmations with tracking details. For real-time updates, contact us via WhatsApp at 0257664762 or 0261404904." },
        { heading: "Payment Issues", body: "If your payment fails, try again or contact us at support@foundersfootsteps.com. We support MTN MoMo, Vodafone Cash, Visa, and Mastercard." },
        { heading: "Contact Support", body: "Phone: 0261404904\nWhatsApp: 0257664762 / 0261404904\nEmail: support@foundersfootsteps.com\n\nBusiness Hours: Mon-Sat 9am-8pm, Sunday 10am-6pm" },
      ],
    },
  },
  {
    slug: "privacy",
    label: "Privacy Policy",
    icon: Shield,
    color: "#c026d3",
    defaultData: {
      title: "Privacy Policy",
      subtitle: "Last updated: January 2026",
      sections: [
        { heading: "1. Information We Collect", body: "We collect information you give us directly: name, email, phone number, delivery address, payment information (processed by certified gateways — we never store your card), and any information you provide when requesting a service quote." },
        { heading: "2. How We Use It", body: "To deliver services, process payments, send you order updates, improve our platform, and — only with your consent — share relevant offers." },
        { heading: "3. Sharing", body: "We share data only with the partners needed to fulfil your order (couriers, technicians, payment processors). We never sell your personal data." },
        { heading: "4. Your Rights", body: "You can request access, correction, or deletion of your data at any time by emailing support@foundersfootsteps.com. We respond within 30 days." },
        { heading: "5. Contact", body: "For any privacy concerns, email support@foundersfootsteps.com." },
      ],
    },
  },
  {
    slug: "terms",
    label: "Terms & Conditions",
    icon: Scale,
    color: "#64748b",
    defaultData: {
      title: "Terms & Conditions",
      subtitle: "Last updated: January 2026",
      sections: [
        { heading: "1. Acceptance of Terms", body: "By accessing or using the Founders & Footsteps platform, you agree to be bound by these Terms of Service." },
        { heading: "2. Services", body: "We provide an online platform connecting customers with Construction, Car Rental, Catering & Events, Travel & Trips, Salon & Beauty, Logistics, Tech Repairs, and Marketplace services." },
        { heading: "3. User Accounts", body: "You are responsible for maintaining the confidentiality of your account credentials. You must provide accurate and complete information when creating an account." },
        { heading: "4. Payments", body: "All prices are in Ghana Cedis (GH₵). Payments are processed through Paystack. We do not store credit card information." },
        { heading: "5. Cancellations", body: "Marketplace orders may be cancelled before dispatch. Service bookings are subject to the cancellation policy of each service line." },
        { heading: "6. Limitation of Liability", body: "Founders & Footsteps shall not be liable for any indirect, incidental, or consequential damages arising from the use of our services." },
        { heading: "7. Contact", body: "For questions about these terms, contact support@foundersfootsteps.com or call 0261404904." },
      ],
    },
  },
  {
    slug: "construction-info",
    label: "Construction Page",
    icon: Home,
    color: "#64748b",
    defaultData: {
      title: "Construction & Real Estate",
      subtitle: "Expert home building & renovation services — from new construction to remodeling.",
      heroImage: "https://images.unsplash.com/photo-1503387762-592deb58ef4e?w=1920&q=80",
      sections: [
        { heading: "What We Offer", body: "New home construction, kitchen and bathroom renovation, home remodeling, roofing and extensions. Submit a project enquiry so the team can review the scope and confirm the available service terms." },
        { heading: "Our Process", body: "1. Free consultation & site inspection\n2. Detailed quotation within 48 hours\n3. 60% deposit to commence work\n4. Regular progress updates\n5. Final walkthrough & handover" },
        { heading: "Quality Tiers", body: "Standard / Economy — local materials, basic finishes\nMid-Market / Modern — POP ceilings, porcelain tiles, fitted kitchen\nPremium / Luxury — imported finishes, smart home tech, luxury furniture" },
      ],
    },
  },
  {
    slug: "car-rental-info",
    label: "Car Rental Page",
    icon: Car,
    color: "#2563eb",
    defaultData: {
      title: "Car Services",
      subtitle: "Premium vehicles for every occasion — from economy cars to luxury SUVs.",
      sections: [
        { heading: "Fleet Overview", body: "Economy hatchbacks, compact sedans, luxury SUVs, passenger vans — clean, well-maintained vehicles delivered to your door or pick up from any major city in Ghana." },
        { heading: "Rental Terms", body: "Rental rates, deposits, mileage limits, cancellation terms and optional equipment are confirmed for each vehicle before a booking is accepted." },
      ],
    },
  },
  {
    slug: "catering-events-info",
    label: "Victory Events Page",
    icon: Utensils,
    color: "#d97706",
    defaultData: {
      title: "Victory Events",
      subtitle: "Unforgettable celebrations with premium catering and full event planning.",
      sections: [
        { heading: "Event Types", body: "Weddings · Corporate events · Birthday parties · Funerals · Engagements · Private dinners" },
        { heading: "What's Included", body: "Base package from GH₵45,000 covers venue setup, professional staff, and standard buffet for 80–95 guests. Menu customisation, drinks, DJ, photography, and decor available as add-ons with live pricing." },
        { heading: "Booking Process", body: "70% deposit secures your date. Balance due 7 days before the event. Final figure confirmed after tasting." },
      ],
    },
  },
  {
    slug: "salon-beauty-info",
    label: "Salon & Beauty Page",
    icon: Scissors,
    color: "#c026d3",
    defaultData: {
      title: "Salon & Beauty",
      subtitle: "Premium salon services to help you look and feel your best.",
      sections: [
        { heading: "Services", body: "Haircut & Style · Hair Coloring · Braids · Weave/Wig Install · Facial Treatment · Manicure · Pedicure · Full Body Massage · Bridal Package · Professional Makeup · Spa Package · Nail Art" },
        { heading: "Booking", body: "Live calendar availability · Mon–Sun · 9am–6pm\nPay online to lock your slot, or pay at the salon.\nArrival: 10 minutes before your appointment." },
      ],
    },
  },
  {
    slug: "logistics-info",
    label: "Logistics Page",
    icon: Truck,
    color: "#059669",
    defaultData: {
      title: "Global Logistics",
      subtitle: "Domestic and international freight, warehousing, and last-mile delivery.",
      sections: [
        { heading: "Services", body: "Shipment enquiries, domestic delivery and international freight options are reviewed individually. Available routes, handling arrangements, delivery estimates and any third-party cover are confirmed before acceptance." },
        { heading: "Coverage", body: "Coverage and route availability are confirmed by the logistics team for each shipment before payment or acceptance." },
      ],
    },
  },
  {
    slug: "tech-repairs-info",
    label: "Tech Repairs Page",
    icon: Wrench,
    color: "#7c3aed",
    defaultData: {
      title: "Tech Repairs",
      subtitle: "Expert repair services for all your devices and electronics.",
      sections: [
        { heading: "Devices We Repair", body: "Phones (Apple, Samsung, Tecno, Infinix, Xiaomi, Google, and more)\nTablets & iPads\nLaptops & MacBooks\nTVs & Displays\nCameras\nHeadphones & Audio equipment" },
        { heading: "Warranty & Pricing", body: "Repair assessment and pricing depend on the device, parts availability and work required. Any warranty, parts specification, collection or delivery terms are provided in writing for the specific job." },
      ],
    },
  },
  {
    slug: "travel-trips-info",
    label: "Travel & Trips Page",
    icon: Plane,
    color: "#0891b2",
    defaultData: {
      title: "Travel & Trips",
      subtitle: "Curated travel experiences and adventure packages across Ghana and beyond.",
      heroImage: "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=1920&q=80",
      sections: [
        { heading: "Trip Types", body: "Beach Getaways · Safari & Wildlife · City Tours · Cultural Experiences · Adventure Trips · Romantic Escapes · Family Vacations · Corporate Retreats" },
        { heading: "What's Included", body: "All our packages include transportation, accommodation, meals, and guided tours. We handle every detail so you can focus on creating memories." },
        { heading: "Popular Destinations", body: "Cape Coast · Elmina · Kakum National Park · Mole National Park · Volta Region · Ada Foah · Busua Beach · Lake Bosomtwe · Accra City Tours" },
        { heading: "Booking Process", body: "Browse available trips, select your dates, pay 50% deposit to secure your spot. Balance due 7 days before departure." },
      ],
    },
  },
  {
    slug: "graphic-design-info",
    label: "Graphic Design Page",
    icon: Palette,
    color: "#f97316",
    defaultData: {
      title: "Graphic Design Studio",
      subtitle: "Professional design services to elevate your brand and grow your business.",
      sections: [
        { heading: "Our Services", body: "Logo Design · Brand Identity · Business Cards · Brochures & Flyers · Social Media Graphics · Web Banners · Packaging Design · T-Shirt Design · Infographics · Book Covers" },
        { heading: "Why Choose Us", body: "Expert designers with diverse industry experience\\n100% original custom designs\\nFast turnaround times\\nUnlimited revisions on premium packages\\nFull ownership rights included" },
        { heading: "Pricing", body: "Logo Design from GH₵500\\nBrand Identity from GH₵3,500\\nPrint Design from GH₵150\\nSocial Media Kit from GH₵800\\nPackaging Design from GH₵1,200" },
        { heading: "Process", body: "1. Submit your brief and requirements\\n2. Receive initial concepts within agreed timeline\\n3. Review and provide feedback\\n4. Revisions until you're satisfied\\n5. Receive final files in all formats" },
      ],
    },
  },
];

const inp = "w-full px-3 py-2.5 rounded-lg border border-slate-200 text-sm focus:outline-none focus:border-blue-500";

function AdminContentInner() {
  const searchParams = useSearchParams();
  const autoSlug = searchParams.get("slug");
  const [activePage, setActivePage] = useState<PageDef | null>(null);
  const [form, setForm] = useState<CmsData | null>(null);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState("");
  const [savedMap, setSavedMap] = useState<Record<string, boolean>>({});
  const [autoOpened, setAutoOpened] = useState(false);

  /* On mount, check which pages have been customised */
  useEffect(() => {
    (async () => {
      try {
        const res = await fetch("/api/cms");
        const json = await res.json();
        if (json.ok && Array.isArray(json.data)) {
          const map: Record<string, boolean> = {};
          for (const row of json.data) {
            map[row.slug] = true;
          }
          setSavedMap(map);
        }
      } catch {
        /* ignore */
      }
    })();
  }, []);

  const flash = (m: string) => {
    setToast(m);
    setTimeout(() => setToast(""), 2500);
  };

  const openEditor = async (page: PageDef) => {
    setActivePage(page);
    // Try loading saved content from DB
    try {
      const res = await fetch(`/api/cms?slug=${encodeURIComponent(page.slug)}`);
      const json = await res.json();
      if (json.ok && json.data && json.data.content) {
        const c = json.data.content as CmsData;
        if (c.title && c.sections) {
          setForm(c);
          return;
        }
      }
    } catch {
      /* fallback */
    }
    // Use default
    setForm(JSON.parse(JSON.stringify(page.defaultData)));
  };

  /* Auto-open a page when navigated from /admin/services?slug=...
     Placed after `openEditor` is declared — the original position referenced
     the `const` before it existed (temporal dead zone). */
  useEffect(() => {
    if (autoSlug && !autoOpened) {
      const match = pages.find((p) => p.slug === autoSlug);
      if (match) {
        setAutoOpened(true);
        openEditor(match);
      }
    }
  }, [autoSlug, autoOpened]);

  const save = async () => {
    if (!activePage || !form) return;
    setSaving(true);
    try {
      const response = await fetch("/api/cms", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          slug: activePage.slug,
          title: form.title,
          content: form,
        }),
      });
      const result = await response.json();
      if (!response.ok || !result.ok) throw new Error(result.error || "Failed to publish");
      setSavedMap((m) => ({ ...m, [activePage.slug]: true }));
      flash("Published successfully!");
    } catch {
      flash("Failed to save.");
    } finally {
      setSaving(false);
    }
  };

  const resetToDefault = () => {
    if (!activePage) return;
    setForm(JSON.parse(JSON.stringify(activePage.defaultData)));
    flash("Reset to defaults — save to apply.");
  };

  const updateSection = (i: number, field: "heading" | "body", value: string) => {
    if (!form) return;
    const sections = [...form.sections];
    sections[i] = { ...sections[i], [field]: value };
    setForm({ ...form, sections });
  };

  const addSection = () => {
    if (!form) return;
    setForm({
      ...form,
      sections: [...form.sections, { heading: "New Section", body: "", image: "" }],
    });
  };

  const removeSection = (i: number) => {
    if (!form) return;
    setForm({
      ...form,
      sections: form.sections.filter((_, j) => j !== i),
    });
  };

  /* ─── Page list view ─── */
  if (!activePage || !form) {
    return (
      <div className="min-h-screen bg-[#eaeef5]">
        <header className="sticky top-0 z-30 bg-white border-b border-slate-200">
          <div className="flex items-center gap-3 px-6 py-4">
            <Link
              href="/admin"
              className="p-2 rounded-lg hover:bg-slate-100"
            >
              <ArrowLeft className="w-5 h-5 text-slate-600" />
            </Link>
            <div>
              <p className="text-[10px] uppercase tracking-[0.28em] text-blue-600 font-semibold">
                Site-wide
              </p>
              <h1 className="font-display text-2xl text-slate-900 leading-none">
                Content Management
              </h1>
            </div>
          </div>
        </header>

        <main className="p-6 lg:p-8 max-w-5xl mx-auto">
          <p className="text-slate-500 mb-6">
            Edit and update every informational page on the site without writing
            code. Changes go live immediately after saving.
          </p>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {pages.map((page) => {
              const Icon = page.icon;
              const customised = savedMap[page.slug];
              return (
                <button
                  key={page.slug}
                  onClick={() => openEditor(page)}
                  className="group text-left bg-white rounded-2xl border border-slate-200 p-6 hover:shadow-xl hover:-translate-y-0.5 transition-all"
                >
                  <div className="flex items-start justify-between mb-4">
                    <div
                      className="w-12 h-12 rounded-xl flex items-center justify-center"
                      style={{
                        background: `${page.color}15`,
                        color: page.color,
                      }}
                    >
                      <Icon className="w-6 h-6" />
                    </div>
                    <ChevronRight className="w-5 h-5 text-slate-300 group-hover:text-slate-600 group-hover:translate-x-1 transition" />
                  </div>
                  <h3 className="font-display text-lg text-slate-900 mb-1">
                    {page.label}
                  </h3>
                  <p className="text-sm text-slate-500">
                    {page.defaultData.sections.length} section
                    {page.defaultData.sections.length !== 1 ? "s" : ""}
                  </p>
                  {customised && (
                    <span className="mt-2 inline-block text-[10px] uppercase tracking-widest text-emerald-600 font-semibold">
                      ✓ Customised
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </main>
      </div>
    );
  }

  /* ─── Editor view ─── */
  const Icon = activePage.icon;
  return (
    <div className="min-h-screen bg-[#eaeef5]">
      <header className="sticky top-0 z-30 bg-white border-b border-slate-200">
        <div className="flex items-center justify-between px-6 py-4">
          <div className="flex items-center gap-3">
            <button
              onClick={() => {
                setActivePage(null);
                setForm(null);
              }}
              className="p-2 rounded-lg hover:bg-slate-100"
            >
              <ArrowLeft className="w-5 h-5 text-slate-600" />
            </button>
            <div
              className="w-10 h-10 rounded-xl flex items-center justify-center"
              style={{
                background: `${activePage.color}15`,
                color: activePage.color,
              }}
            >
              <Icon className="w-5 h-5" />
            </div>
            <div>
              <p
                className="text-[10px] uppercase tracking-[0.28em] font-semibold"
                style={{ color: activePage.color }}
              >
                Editing
              </p>
              <h1 className="font-display text-xl text-slate-900 leading-none">
                {activePage.label}
              </h1>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={resetToDefault}
              className="px-4 py-2.5 rounded-full border border-slate-200 text-slate-700 text-sm font-semibold hover:bg-slate-50 flex items-center gap-2"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Reset
            </button>
            <button
              onClick={save}
              disabled={saving}
              className="px-5 py-2.5 rounded-full bg-slate-900 text-white text-sm font-semibold hover:bg-blue-600 flex items-center gap-2 disabled:opacity-50"
            >
              <Save className="w-4 h-4" />{" "}
              {saving ? "Saving…" : "Publish"}
            </button>
          </div>
        </div>
      </header>

      <main className="p-6 lg:p-8 max-w-4xl mx-auto space-y-6">
        {/* Page meta */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
          <h2 className="font-display text-lg text-slate-900 flex items-center gap-2">
            <Pencil className="w-4 h-4" /> Page Settings
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-semibold uppercase tracking-widest text-slate-700 block mb-1.5">
                Page Title
              </label>
              <input
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                className={inp}
              />
            </div>
            <div>
              <label className="text-xs font-semibold uppercase tracking-widest text-slate-700 block mb-1.5">
                Subtitle
              </label>
              <input
                value={form.subtitle || ""}
                onChange={(e) =>
                  setForm({ ...form, subtitle: e.target.value })
                }
                className={inp}
                placeholder="Optional subtitle"
              />
            </div>
            <div className="md:col-span-2">
              <ImageUpload
                value={form.heroImage || ""}
                onChange={(url) => setForm({ ...form, heroImage: url })}
                label="Hero / Banner Image"
                hint="Upload or paste a URL for the page hero banner"
              />
            </div>
          </div>
        </div>

        {/* Sections */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg text-slate-900 flex items-center gap-2">
              <FileText className="w-4 h-4" /> Sections (
              {form.sections.length})
            </h2>
            <button
              onClick={addSection}
              className="px-4 py-2 rounded-full bg-slate-900 text-white text-sm font-semibold hover:bg-blue-600 flex items-center gap-2"
            >
              <Plus className="w-4 h-4" /> Add section
            </button>
          </div>

          {form.sections.map((sec, i) => (
            <div
              key={i}
              className="bg-white rounded-2xl border border-slate-200 p-6 space-y-3"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-widest text-slate-500">
                  Section {i + 1}
                </span>
                <div className="flex items-center gap-1">
                  {i > 0 && (
                    <button
                      onClick={() => {
                        const s = [...form.sections];
                        [s[i - 1], s[i]] = [s[i], s[i - 1]];
                        setForm({ ...form, sections: s });
                      }}
                      className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-400 hover:text-slate-700"
                      title="Move up"
                    >
                      <ChevronUp className="w-4 h-4" />
                    </button>
                  )}
                  {i < form.sections.length - 1 && (
                    <button
                      onClick={() => {
                        const s = [...form.sections];
                        [s[i], s[i + 1]] = [s[i + 1], s[i]];
                        setForm({ ...form, sections: s });
                      }}
                      className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-400 hover:text-slate-700"
                      title="Move down"
                    >
                      <ChevronDownIcon className="w-4 h-4" />
                    </button>
                  )}
                  <button
                    onClick={() => removeSection(i)}
                    className="p-1.5 rounded-lg hover:bg-red-50 text-slate-400 hover:text-red-500"
                    title="Remove section"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
              <div>
                <label className="text-xs font-semibold uppercase tracking-widest text-slate-700 block mb-1">
                  Heading
                </label>
                <input
                  value={sec.heading}
                  onChange={(e) =>
                    updateSection(i, "heading", e.target.value)
                  }
                  className={inp}
                />
              </div>
              <div>
                <label className="text-xs font-semibold uppercase tracking-widest text-slate-700 block mb-1">
                  Body
                </label>
                <textarea
                  value={sec.body}
                  onChange={(e) =>
                    updateSection(i, "body", e.target.value)
                  }
                  rows={5}
                  className={`${inp} resize-none`}
                />
                <p className="text-[10px] text-slate-400 mt-1">For team members: use &quot;Role: …&quot;, &quot;Image: url&quot;, &quot;Bio: …&quot; on separate lines</p>
              </div>
              <div>
                <ImageUpload
                  value={sec.image || ""}
                  onChange={(url) => {
                    const sections = [...form.sections];
                    sections[i] = { ...sections[i], image: url };
                    setForm({ ...form, sections });
                  }}
                  label="Section Image (optional)"
                  hint="Upload a photo for this section — e.g. team headshot, project photo"
                />
              </div>
            </div>
          ))}
        </div>
      </main>

      {/* Toast */}
      {toast && (
        <div className="fixed bottom-6 right-6 z-[60] bg-slate-900 text-white px-5 py-3 rounded-full shadow-xl flex items-center gap-2 animate-[rise_.3s_ease]">
          <Check className="w-4 h-4 text-emerald-400" /> {toast}
        </div>
      )}

      <style jsx global>{`
        @keyframes rise {
          from {
            opacity: 0;
            transform: translateY(8px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
      `}</style>
    </div>
  );
}

export default function AdminContentPage() {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center"><p className="text-slate-500 animate-pulse">Loading…</p></div>}>
      <AdminContentInner />
    </Suspense>
  );
}
