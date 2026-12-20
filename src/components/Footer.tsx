"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { Mail, Phone, MapPin, MessageCircle, ArrowUpRight } from "lucide-react";
import RequestQuoteModal from "./RequestQuoteModal";
import { normalizeBranding } from "@/lib/branding";

type BrandingData = { logo?: string; logoMark?: string; brandName?: string; tagline?: string; brandColor?: string; phone?: string; whatsapp?: string; email?: string; address?: string; footerText?: string };

const services = [
  { name: "Construction", href: "/services/construction" },
  { name: "Car Services", href: "/services/car-rental" },
  { name: "Victory Events", href: "/services/catering-events" },
  { name: "Travel & Trips", href: "/services/travel-trips" },
  { name: "Salon & Beauty", href: "/services/salon-beauty" },
  { name: "Logistics", href: "/services/logistics" },
  { name: "Tech Repairs", href: "/services/tech-repairs" },
  { name: "Graphic Design", href: "/services/graphic-design" },
  { name: "Marketplace", href: "/marketplace" },
];

const company = [
  { name: "About Us", href: "/about" },
  { name: "Our Founder", href: "/about#founder" },
  { name: "Careers", href: "/careers" },
  { name: "Press", href: "/press" },
  { name: "Contact", href: "/contact" },
];

const support = [
  { name: "Help Centre", href: "/help" },
  { name: "FAQs", href: "/faq" },
  { name: "My Account", href: "/account" },
  { name: "Returns & Refunds", href: "/returns" },
  { name: "Privacy Policy", href: "/privacy" },
  { name: "Terms & Conditions", href: "/terms" },
];

export default function Footer() {
  const [b, setB] = useState<BrandingData>({});
  useEffect(() => {
    // Try localStorage first
    try {
      const s = localStorage.getItem("ff_branding");
      if (s) setB(normalizeBranding(JSON.parse(s)));
    } catch { /* ignore */ }
    
    // Then fetch from server
    fetch("/api/admin/branding")
      .then((res) => res.json())
      .then((data) => {
        if (data.ok && data.data) {
          setB(normalizeBranding(data.data));
          localStorage.setItem("ff_branding", JSON.stringify(normalizeBranding(data.data)));
        }
      })
      .catch(() => {});
  }, []);
  return (
    <footer className="bg-[#3B241A] text-white">
      <div className="bg-[#2E1B13]/70 border-y border-[#DCCBB5]/15 py-10">
        <div className="container mx-auto px-4 flex flex-col md:flex-row items-center justify-between gap-6">
          <div>
            <p className="text-[10px] uppercase tracking-[0.28em] text-[#DCCBB5] font-semibold mb-2">Have a project in mind?</p>
            <h4 className="font-display text-2xl md:text-3xl">Get a free consultation & detailed quote</h4>
          </div>
          <div className="flex flex-wrap gap-3">
            <RequestQuoteModal topic="General Inquiry" buttonLabel="Request a free quote" className="px-6 py-3 rounded-full font-semibold transition" variant="solid" />
            <a href="https://wa.me/233257664762?text=Hello%20Founders%20%26%20Footsteps" target="_blank" rel="noreferrer" className="px-6 py-3 rounded-full border border-[#DCCBB5]/40 text-white font-semibold hover:bg-[#F5EBDD]/10 transition flex items-center gap-2">
              <MessageCircle className="w-4 h-4" /> Chat on WhatsApp
            </a>
          </div>
        </div>
      </div>
      <div className="container mx-auto px-4 py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-12">
          <div className="lg:col-span-2">
            <Link href="/" className="flex items-center gap-2 mb-6">
              {b.logo ? (
                <img src={b.logo} alt={b.brandName || "Founders & Footsteps"} className="h-9 max-w-[180px] object-contain" />
              ) : (
                <>
                  {b.logoMark ? (
                    <img src={b.logoMark} alt="" className="w-9 h-9 rounded-lg object-cover flex-shrink-0" />
                  ) : (
                    <div className="w-9 h-9 rounded-lg text-white flex items-center justify-center font-bold text-base flex-shrink-0" style={{ backgroundColor: b.brandColor || "#A8794E" }}>
                      {(b.brandName || "F").charAt(0).toUpperCase()}
                    </div>
                  )}
                  <div>
                    <h2 className="text-base font-bold text-white leading-none">{b.brandName || "Founders & Footsteps"}</h2>
                    {b.tagline && <p className="text-xs text-[#DCCBB5] mt-0.5">{b.tagline}</p>}
                  </div>
                </>
              )}
            </Link>
            <p className="text-[#DCCBB5] text-sm mb-6 max-w-sm leading-relaxed">
              Founders &amp; Footsteps is a growing business group. The Marketplace is our first public launch, with Victory Events and additional businesses forming part of our wider vision.
            </p>
            <div className="flex gap-2 mb-6">
              <a href="https://whatsapp.com/channel/0029VbCRKYZ8fewuzp4cvU11" target="_blank" rel="noreferrer" className="w-10 h-10 rounded-full bg-[#F5EBDD]/10 flex items-center justify-center hover:bg-[#F5EBDD]/20 transition-colors text-sm">WA</a>
              <a href="https://wa.me/233257664762" target="_blank" rel="noreferrer" className="w-10 h-10 rounded-full bg-[#F5EBDD]/10 flex items-center justify-center hover:bg-[#F5EBDD]/20 transition-colors">
                <MessageCircle className="w-4 h-4" />
              </a>
            </div>
            <div className="space-y-3 text-sm">
              <div className="flex items-start gap-3 text-[#DCCBB5]"><Phone className="w-4 h-4 mt-0.5 flex-shrink-0" /> <span>{b.phone || "0261404904"}</span></div>
              <div className="flex items-start gap-3 text-[#DCCBB5]"><MessageCircle className="w-4 h-4 mt-0.5 flex-shrink-0" /> <span>WhatsApp: {b.whatsapp || "0257664762"}</span></div>
              <div className="flex items-start gap-3 text-[#DCCBB5]"><Mail className="w-4 h-4 mt-0.5 flex-shrink-0" /> <span>{b.email || "support@foundersfootsteps.com"}</span></div>
              <div className="flex items-start gap-3 text-[#DCCBB5]"><MapPin className="w-4 h-4 mt-0.5 flex-shrink-0" /> <span>{b.address || "Accra, Ghana"}</span></div>
            </div>
          </div>
          <div>
            <h4 className="font-bold text-sm uppercase tracking-widest text-[#F5EBDD] mb-6">Our Services</h4>
            <ul className="space-y-3">
              {services.map((s) => <li key={s.href}><Link href={s.href} className="text-[#DCCBB5] hover:text-white text-sm flex items-center gap-1.5 group">{s.name}<ArrowUpRight className="w-3 h-3 opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 transition-all" /></Link></li>)}
            </ul>
          </div>
          <div>
            <h4 className="font-bold text-sm uppercase tracking-widest text-[#F5EBDD] mb-6">Company</h4>
            <ul className="space-y-3">
              {company.map((c) => <li key={c.name}><Link href={c.href} className="text-[#DCCBB5] hover:text-white text-sm flex items-center gap-1.5 group">{c.name}<ArrowUpRight className="w-3 h-3 opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 transition-all" /></Link></li>)}
            </ul>
          </div>
          <div>
            <h4 className="font-bold text-sm uppercase tracking-widest text-[#F5EBDD] mb-6">Support</h4>
            <ul className="space-y-3">
              {support.map((s) => <li key={s.name}><Link href={s.href} className="text-[#DCCBB5] hover:text-white text-sm flex items-center gap-1.5 group">{s.name}<ArrowUpRight className="w-3 h-3 opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 transition-all" /></Link></li>)}
            </ul>
          </div>
        </div>
      </div>
      <div className="border-t border-[#DCCBB5]/15">
        <div className="container mx-auto px-4 py-6 flex flex-col md:flex-row items-center justify-between gap-4">
          <p className="text-[#DCCBB5]/70 text-sm">{b.footerText || `© ${new Date().getFullYear()} Founders & Footsteps · Apex Lifestyle Syndicate. All rights reserved.`}</p>
          <div className="flex items-center gap-2">
            {["MTN", "Vodafone", "Visa", "Mastercard", "Mobile Money"].map((p) => <span key={p} className="text-[10px] uppercase tracking-widest text-white/40 px-2 py-1 border border-[#DCCBB5]/15 rounded">{p}</span>)}
          </div>
        </div>
      </div>
    </footer>
  );
}
