"use client";

import { useState, useEffect } from "react";
import {
  Smartphone, Laptop, Monitor, Tv, Headphones, Wrench, CheckCircle2,
  ArrowRight, Shield, Clock, Truck, Code, Globe, Database, Cpu,
  Wifi, Camera, Tablet, HardDrive, Star, Phone, Mail, MessageCircle,
  Zap, Users, Award, ChevronDown, ChevronUp, Package
} from "lucide-react";
import { addSubmission } from "@/lib/submissions";
import { useAuth } from "@/components/AuthProvider";
import NotifyStatus from "@/components/NotifyStatus";
import ServiceInfoBanner from "@/components/ServiceInfoBanner";
import Link from "next/link";

// USD to GHS rate
const USD_TO_GHS = 15.5;
const usd = (amount: number) => Math.round(amount * USD_TO_GHS);

type ServiceCategory = "repairs" | "software" | "web" | "mobile" | "network" | "business";

const CATEGORIES: { id: ServiceCategory; label: string; icon: React.ReactNode; color: string; desc: string }[] = [
  { id: "repairs",  label: "Device Repairs",      icon: <Wrench className="w-5 h-5" />,   color: "#7c3aed", desc: "Phones, laptops, TVs, cameras & all electronics" },
  { id: "software", label: "Software & OS",        icon: <Cpu className="w-5 h-5" />,      color: "#2563eb", desc: "Installations, virus removal, data recovery" },
  { id: "web",      label: "Web Development",      icon: <Globe className="w-5 h-5" />,    color: "#0891b2", desc: "Websites, web apps, e-commerce & portals" },
  { id: "mobile",   label: "Mobile Apps",          icon: <Smartphone className="w-5 h-5" />, color: "#059669", desc: "iOS & Android apps, cross-platform builds" },
  { id: "network",  label: "Network & IT Setup",   icon: <Wifi className="w-5 h-5" />,     color: "#d97706", desc: "CCTV, networking, server setup, IT infrastructure" },
  { id: "business", label: "Business IT Solutions", icon: <Database className="w-5 h-5" />, color: "#dc2626", desc: "ERP, POS, custom software, digital transformation" },
];

/**
 * Builds the service catalogue at a given USD→GHS rate.
 * Prices are quoted in USD and converted on display, so a single rate change
 * updates every USD-denominated service at once (see /api/fx).
 */
const buildServices = (rate: number) => {
  const usd = (amount: number) => Math.round(amount * rate);
  const SERVICES: Record<ServiceCategory, { id: string; name: string; price: number; unit: string; desc: string; urgent?: number }[]> = {
  repairs: [
    { id: "screen-phone",     name: "Phone Screen Replacement",    price: 350,   unit: "device",  desc: "OEM quality screens, all brands", urgent: 500 },
    { id: "screen-laptop",    name: "Laptop Screen Replacement",   price: 600,   unit: "device",  desc: "LED/IPS screens, all models" },
    { id: "battery-phone",    name: "Phone Battery Replacement",   price: 180,   unit: "device",  desc: "Genuine capacity batteries" },
    { id: "battery-laptop",   name: "Laptop Battery Replacement",  price: 350,   unit: "device",  desc: "Long-life replacement batteries" },
    { id: "charging-port",    name: "Charging Port Repair",        price: 200,   unit: "device",  desc: "USB-C, Lightning, micro-USB" },
    { id: "water-damage",     name: "Water Damage Repair",         price: 300,   unit: "device",  desc: "Full diagnosis + ultrasonic clean" },
    { id: "panel-tv",         name: "TV Panel / Board Repair",     price: 900,   unit: "device",  desc: "Smart TVs, LED/OLED panels" },
    { id: "motherboard",      name: "Motherboard Repair",          price: 700,   unit: "device",  desc: "Chip-level repairs, BGA reballing" },
    { id: "data-recovery",    name: "Data Recovery",               price: 400,   unit: "device",  desc: "HDD/SSD/phone storage recovery" },
    { id: "camera-repair",    name: "Camera Repair / Module",      price: 350,   unit: "device",  desc: "Front & rear camera modules" },
    { id: "speaker-mic",      name: "Speaker / Microphone",        price: 150,   unit: "device",  desc: "Audio component repairs" },
    { id: "hinge-casing",     name: "Hinge / Casing Repair",       price: 250,   unit: "device",  desc: "Mechanical & cosmetic repairs" },
  ],
  software: [
    { id: "os-install",       name: "OS Installation (Windows/macOS/Linux)", price: 150, unit: "device", desc: "Clean install + drivers" },
    { id: "virus-removal",    name: "Virus & Malware Removal",     price: 120,   unit: "device",  desc: "Full scan + protection setup" },
    { id: "software-setup",   name: "Software Installation & Setup", price: 100, unit: "device",  desc: "Office, Adobe, any software suite" },
    { id: "data-backup",      name: "Data Backup & Migration",     price: 200,   unit: "session", desc: "Safe transfer of all your files" },
    { id: "pc-optimization",  name: "PC Speed Optimization",       price: 150,   unit: "device",  desc: "Registry clean, startup fix, SSD upgrade" },
    { id: "remote-support",   name: "Remote IT Support",           price: 80,    unit: "hour",    desc: "Online troubleshooting & fixes" },
  ],
  web: [
    { id: "landing-page",     name: "Landing Page",                price: usd(200),  unit: "project", desc: "1-5 pages, mobile responsive" },
    { id: "business-website", name: "Business Website",            price: usd(500),  unit: "project", desc: "8-15 pages + CMS + contact forms" },
    { id: "ecommerce",        name: "E-Commerce Website",          price: usd(800),  unit: "project", desc: "Product listings, cart, payments" },
    { id: "web-app",          name: "Custom Web Application",      price: usd(1500), unit: "project", desc: "Full-stack app, DB, user auth" },
    { id: "portal",           name: "Client/Admin Portal",         price: usd(2000), unit: "project", desc: "Dashboard, reports, user management" },
    { id: "website-redesign", name: "Website Redesign",            price: usd(300),  unit: "project", desc: "Modern UI/UX overhaul" },
    { id: "web-maintenance",  name: "Monthly Maintenance",         price: usd(35),   unit: "month",   desc: "Updates, security, backups" },
  ],
  mobile: [
    { id: "android-app",      name: "Android App",                 price: usd(800),  unit: "project", desc: "Native Kotlin/Java + Play Store" },
    { id: "ios-app",          name: "iOS App",                     price: usd(1000), unit: "project", desc: "Native Swift + App Store" },
    { id: "cross-platform",   name: "Cross-Platform App (React Native/Flutter)", price: usd(1200), unit: "project", desc: "iOS + Android from one codebase" },
    { id: "app-redesign",     name: "App UI/UX Redesign",          price: usd(400),  unit: "project", desc: "Modern interface overhaul" },
    { id: "app-maintenance",  name: "App Monthly Maintenance",     price: usd(50),   unit: "month",   desc: "Bug fixes, updates, monitoring" },
  ],
  network: [
    { id: "cctv-install",     name: "CCTV Installation",           price: 1200,  unit: "system", desc: "4-8 cameras + DVR/NVR + remote viewing" },
    { id: "network-setup",    name: "Office Network Setup",        price: 1500,  unit: "project", desc: "WiFi, switches, firewall, cabling" },
    { id: "server-setup",     name: "Server Setup & Config",       price: 2500,  unit: "project", desc: "Windows/Linux server + domain" },
    { id: "wifi-setup",       name: "WiFi Optimization",           price: 400,   unit: "project", desc: "Mesh network, dead zone elimination" },
    { id: "it-audit",         name: "IT Infrastructure Audit",     price: 600,   unit: "session", desc: "Full assessment + improvement plan" },
    { id: "it-support",       name: "Monthly IT Support",          price: 800,   unit: "month",   desc: "On-site + remote support" },
  ],
  business: [
    { id: "pos-system",       name: "POS System",                  price: usd(500),  unit: "project", desc: "Sales, inventory, receipts, reports" },
    { id: "erp-system",       name: "ERP / Business System",       price: usd(2000), unit: "project", desc: "Accounting, HR, inventory, CRM" },
    { id: "custom-software",  name: "Custom Software",             price: usd(1500), unit: "project", desc: "Any bespoke business application" },
    { id: "database-design",  name: "Database Architecture",       price: usd(600),  unit: "project", desc: "PostgreSQL, MySQL, MongoDB design" },
    { id: "api-development",  name: "API Development & Integration", price: usd(700), unit: "project", desc: "REST/GraphQL APIs, 3rd-party integrations" },
    { id: "digital-transform", name: "Digital Transformation Consulting", price: usd(1000), unit: "project", desc: "Strategy, roadmap, implementation" },
  ],
};
  return SERVICES;
};

const WHY_US = [
  { icon: <Award className="w-5 h-5" />, title: "Certified Engineers", desc: "All technicians are certified with 5+ years experience" },
  { icon: <Shield className="w-5 h-5" />, title: "Warranty on All Work", desc: "90-day guarantee on all repairs and software work" },
  { icon: <Clock className="w-5 h-5" />, title: "Fast Turnaround", desc: "Most repairs done same day or within 24 hours" },
  { icon: <Truck className="w-5 h-5" />, title: "Pickup & Delivery", desc: "Free pickup and delivery in Accra for orders over GH₵500" },
];

const FAQS = [
  { q: "Do you provide a warranty on repairs?", a: "Yes. All hardware repairs carry a 90-day warranty. Software installations have a 30-day support period. Web/app projects include 3 months of free bug fixes after launch." },
  { q: "How long does a typical phone repair take?", a: "Most screen replacements and battery changes are completed within 2-4 hours. Complex motherboard repairs may take 1-2 days." },
  { q: "Can you build both a website and mobile app?", a: "Absolutely. TechFix Ghana does full-stack development — websites, web apps, mobile apps (iOS + Android), and custom business software. We handle everything from design to deployment." },
  { q: "Do you work with businesses outside Ghana?", a: "Yes. Our web, mobile, and software development services are available globally. We work with clients remotely across Africa, Europe, and beyond." },
  { q: "How are prices for USD projects billed?", a: "All prices are displayed and invoiced in Ghana Cedis (GH₵). The USD amounts shown are converted at the prevailing rate at the time of invoicing." },
];

export default function TechRepairsPage() {
  const { user } = useAuth();
  const [activeCategory, setActiveCategory] = useState<ServiceCategory>("repairs");
  const [selectedService, setSelectedService] = useState<string>("");
  const [urgency, setUrgency] = useState<"standard" | "urgent">("standard");
  const [form, setForm] = useState({
    firstName: "", lastName: "", email: "", phone: "",
    deviceType: "", deviceBrand: "", deviceModel: "",
    issueDescription: "", preferPickup: false,
    pickupAddress: "", projectBrief: "",
  });
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [openFaq, setOpenFaq] = useState<number | null>(null);

  // Prices start at the fallback rate and update once /api/fx answers, so the
  // USD→GHS conversion tracks the market instead of a frozen constant.
  const [services, setServices] = useState(() => buildServices(USD_TO_GHS));
  const [rateInfo, setRateInfo] = useState<{ rate: number; live: boolean }>({
    rate: USD_TO_GHS,
    live: false,
  });

  useEffect(() => {
    let alive = true;
    fetch("/api/fx")
      .then((r) => r.json())
      .then((d) => {
        const rate = typeof d?.rate === "number" && d.rate > 0 ? d.rate : USD_TO_GHS;
        if (!alive) return;
        setServices(buildServices(rate));
        setRateInfo({ rate, live: Boolean(d?.live) });
      })
      .catch(() => {});
    return () => { alive = false; };
  }, []);

  useEffect(() => {
    if (user) setForm(p => ({ ...p, firstName: user.firstName || "", lastName: user.lastName || "", email: user.email || "", phone: user.phone || "" }));
  }, [user]);

  const selectedSvc = services[activeCategory].find(s => s.id === selectedService);
  const isRepair = activeCategory === "repairs" || activeCategory === "software";
  const totalPrice = selectedSvc ? (urgency === "urgent" && (selectedSvc as {urgent?: number}).urgent ? (selectedSvc as {urgent: number}).urgent : selectedSvc.price) : 0;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedService) { alert("Please select a service"); return; }
    setSubmitting(true);
    try {
      await addSubmission({
        type: "tech-repair",
        total: totalPrice || undefined,
        currency: "GHS",
        customer: { firstName: user?.firstName || form.firstName, lastName: user?.lastName || form.lastName, email: user?.email || form.email, phone: user?.phone || form.phone },
        summary: `${selectedSvc?.name}${urgency === "urgent" ? " [URGENT]" : ""} · ${form.deviceBrand || ""} ${form.deviceModel || ""}`.trim(),
        payload: {
          category: activeCategory,
          serviceId: selectedService,
          serviceName: selectedSvc?.name,
          urgency,
          deviceType: form.deviceType,
          deviceBrand: form.deviceBrand,
          deviceModel: form.deviceModel,
          issueDescription: form.issueDescription,
          projectBrief: form.projectBrief,
          preferPickup: form.preferPickup,
          pickupAddress: form.pickupAddress,
          estimatedPrice: totalPrice,
        },
      });
      setSubmitted(true);
    } finally {
      setSubmitting(false);
    }
  };

  if (submitted) return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
      <div className="bg-white rounded-3xl shadow-xl p-10 max-w-lg w-full text-center">
        <div className="w-20 h-20 rounded-full bg-violet-100 flex items-center justify-center mx-auto mb-5">
          <CheckCircle2 className="w-10 h-10 text-violet-600" />
        </div>
        <h2 className="font-display text-2xl text-slate-900 mb-2">Request Received!</h2>
        <p className="text-slate-600 mb-2">Our TechFix team will contact you within 1 hour to confirm.</p>
        {selectedSvc && totalPrice > 0 && <p className="text-slate-700 font-semibold mb-5">Estimated: GH₵{totalPrice.toLocaleString()}</p>}
        <div className="bg-slate-50 rounded-2xl p-4 mb-5">
          <NotifyStatus email={user?.email || form.email} phone={user?.phone || form.phone} />
        </div>
        <button onClick={() => { setSubmitted(false); setSelectedService(""); }} className="px-6 py-3 rounded-full bg-violet-600 text-white font-semibold hover:bg-violet-700">Submit Another</button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Hero */}
      <section className="bg-slate-900 text-white">
        <div className="container mx-auto px-4 py-14">
          <p className="text-[11px] uppercase tracking-[0.28em] text-amber-400 font-semibold mb-2">TechFix Ghana — Part of Founders &amp; Footsteps</p>
          <h1 className="font-display text-4xl md:text-5xl leading-tight mb-4">
            Device Repairs. Software. Apps.<br />
            <span className="text-blue-400">IT Solutions.</span>
          </h1>
          <p className="text-slate-400 text-base max-w-2xl mb-6">
            From cracked phone screens to full enterprise software — TechFix Ghana is your one-stop technology partner. Certified engineers, guaranteed work, fast turnaround.
          </p>
          <div className="flex flex-wrap gap-3 mb-10">
            <a href="#book" className="px-6 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-semibold flex items-center gap-2 transition-colors text-sm">
              Book a Service <ArrowRight className="w-4 h-4" />
            </a>
            <a href="tel:+233261404904" className="px-6 py-2.5 rounded-lg bg-white/10 border border-white/20 text-white font-semibold hover:bg-white/20 transition-colors flex items-center gap-2 text-sm">
              <Phone className="w-4 h-4" /> Call Now
            </a>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {[
              /* Only commitments that are written policy below — the previous
                 "5,000+ Devices Repaired" / "200+ Apps Delivered" figures had
                 no evidence behind them and have been removed. */
              { n: "90-Day", l: "Repair Warranty" },
              { n: "30-Day", l: "Software Support" },
              { n: "Free",   l: "Accra Pickup over GH₵500" },
              { n: "Upfront", l: "Pricing, No Surprises" },
            ].map(s => (
              <div key={s.l} className="bg-white/5 border border-white/10 rounded-xl p-4 text-center">
                <p className="font-bold text-xl text-white">{s.n}</p>
                <p className="text-slate-400 text-xs mt-1">{s.l}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <ServiceInfoBanner slug="tech-repairs" />

      {/* Why us */}
      <section className="container mx-auto px-4 py-12">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {WHY_US.map((w, i) => (
            <div key={i} className="bg-white rounded-2xl p-5 border border-slate-100 shadow-sm hover:shadow-md transition-shadow">
              <div className="w-10 h-10 rounded-xl bg-violet-50 flex items-center justify-center text-violet-600 mb-3">{w.icon}</div>
              <p className="font-semibold text-slate-900 text-sm mb-1">{w.title}</p>
              <p className="text-xs text-slate-500 leading-relaxed">{w.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Booking form */}
      <section id="book" className="container mx-auto px-4 pb-16">
        <div className="max-w-4xl mx-auto">
          <h2 className="font-display text-3xl text-slate-900 mb-2 text-center">Book a Service</h2>
          <p className="text-slate-500 text-center mb-8">Select a category, choose your service, and we&apos;ll handle the rest.</p>

          {/* Category tabs */}
          <div className="grid grid-cols-2 md:grid-cols-3 gap-3 mb-8">
            {CATEGORIES.map(cat => (
              <button key={cat.id} onClick={() => { setActiveCategory(cat.id); setSelectedService(""); }}
                className={`p-4 rounded-2xl border-2 text-left transition-all ${activeCategory === cat.id ? "border-current shadow-lg" : "border-slate-200 hover:border-slate-300 bg-white"}`}
                style={activeCategory === cat.id ? { borderColor: cat.color, background: `${cat.color}10` } : {}}>
                <div className="flex items-center gap-3 mb-2">
                  <div className="w-9 h-9 rounded-xl flex items-center justify-center" style={{ background: `${cat.color}15`, color: cat.color }}>{cat.icon}</div>
                  <p className="font-semibold text-slate-900 text-sm">{cat.label}</p>
                </div>
                <p className="text-xs text-slate-500">{cat.desc}</p>
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-[1fr_340px] gap-8">
            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Service list */}
              <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
                <div className="px-5 py-4 bg-slate-50 border-b border-slate-200">
                  <h3 className="font-semibold text-slate-900">Select a Service</h3>
                </div>
                <div className="divide-y divide-slate-100">
                  {services[activeCategory].map(svc => (
                    <button key={svc.id} type="button" onClick={() => setSelectedService(svc.id)}
                      className={`w-full flex items-center justify-between px-5 py-4 text-left hover:bg-slate-50 transition-colors ${selectedService === svc.id ? "bg-violet-50 border-l-4 border-violet-500" : ""}`}>
                      <div className="flex-1 min-w-0 mr-4">
                        <p className="font-semibold text-slate-900 text-sm">{svc.name}</p>
                        <p className="text-xs text-slate-500 mt-0.5">{svc.desc}</p>
                      </div>
                      <div className="text-right flex-shrink-0">
                        <p className="font-bold text-slate-900 text-sm">GH₵{svc.price.toLocaleString()}</p>
                        <p className="text-[10px] text-slate-400">/{svc.unit}</p>
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Urgency (for repairs) */}
              {isRepair && selectedService && (
                <div className="bg-white rounded-2xl border border-slate-200 p-5">
                  <h3 className="font-semibold text-slate-900 mb-3">Urgency</h3>
                  <div className="grid grid-cols-2 gap-3">
                    <button type="button" onClick={() => setUrgency("standard")} className={`p-3 rounded-xl border-2 text-center transition-all ${urgency === "standard" ? "border-blue-500 bg-blue-50" : "border-slate-200"}`}>
                      <Clock className="w-5 h-5 mx-auto mb-1 text-blue-600" />
                      <p className="font-semibold text-sm text-slate-900">Standard</p>
                      <p className="text-xs text-slate-500">Within 24 hours</p>
                    </button>
                    <button type="button" onClick={() => setUrgency("urgent")} className={`p-3 rounded-xl border-2 text-center transition-all ${urgency === "urgent" ? "border-orange-500 bg-orange-50" : "border-slate-200"}`}>
                      <Zap className="w-5 h-5 mx-auto mb-1 text-orange-600" />
                      <p className="font-semibold text-sm text-slate-900">Urgent</p>
                      <p className="text-xs text-slate-500">2-4 hours (+fee)</p>
                    </button>
                  </div>
                </div>
              )}

              {/* Device details (for repairs) */}
              {isRepair && (
                <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
                  <h3 className="font-semibold text-slate-900">Device Details</h3>
                  <div className="grid grid-cols-3 gap-3">
                    <div><label className="text-xs font-semibold text-slate-600 uppercase tracking-wide block mb-1.5">Device Type</label>
                      <select value={form.deviceType} onChange={e => setForm({...form, deviceType: e.target.value})} className="w-full px-3 py-2.5 rounded-lg border border-slate-200 text-sm focus:outline-none focus:border-violet-500">
                        <option value="">Select</option>
                        <option>iPhone</option><option>Samsung</option><option>Tecno</option><option>Infinix</option><option>Laptop</option><option>Desktop</option><option>TV</option><option>Tablet</option><option>Camera</option><option>Other</option>
                      </select>
                    </div>
                    <div><label className="text-xs font-semibold text-slate-600 uppercase tracking-wide block mb-1.5">Brand</label><input value={form.deviceBrand} onChange={e => setForm({...form, deviceBrand: e.target.value})} className="w-full px-3 py-2.5 rounded-lg border border-slate-200 text-sm focus:outline-none focus:border-violet-500" placeholder="Apple, Samsung…" /></div>
                    <div><label className="text-xs font-semibold text-slate-600 uppercase tracking-wide block mb-1.5">Model</label><input value={form.deviceModel} onChange={e => setForm({...form, deviceModel: e.target.value})} className="w-full px-3 py-2.5 rounded-lg border border-slate-200 text-sm focus:outline-none focus:border-violet-500" placeholder="iPhone 15, A55…" /></div>
                  </div>
                  <div><label className="text-xs font-semibold text-slate-600 uppercase tracking-wide block mb-1.5">Describe the problem</label>
                    <textarea value={form.issueDescription} onChange={e => setForm({...form, issueDescription: e.target.value})} rows={3} className="w-full px-3 py-2.5 rounded-lg border border-slate-200 text-sm focus:outline-none focus:border-violet-500 resize-none" placeholder="What exactly is wrong? When did it start?" />
                  </div>
                  <label className="flex items-center gap-3 cursor-pointer">
                    <input type="checkbox" checked={form.preferPickup} onChange={e => setForm({...form, preferPickup: e.target.checked})} className="w-4 h-4 rounded accent-violet-600" />
                    <span className="text-sm text-slate-700">Request free pickup (Accra only, orders GH₵500+)</span>
                  </label>
                  {form.preferPickup && <input value={form.pickupAddress} onChange={e => setForm({...form, pickupAddress: e.target.value})} className="w-full px-3 py-2.5 rounded-lg border border-slate-200 text-sm focus:outline-none focus:border-violet-500" placeholder="Your pickup address" />}
                </div>
              )}

              {/* Project brief (for web/app/business) */}
              {!isRepair && (
                <div className="bg-white rounded-2xl border border-slate-200 p-5">
                  <h3 className="font-semibold text-slate-900 mb-3">Project Brief</h3>
                  <textarea value={form.projectBrief} onChange={e => setForm({...form, projectBrief: e.target.value})} rows={5} className="w-full px-3 py-2.5 rounded-lg border border-slate-200 text-sm focus:outline-none focus:border-violet-500 resize-none" placeholder="Describe your project, goals, features needed, timeline, and any references…" />
                </div>
              )}

              {/* Contact */}
              <div className="bg-white rounded-2xl border border-slate-200 p-5">
                <h3 className="font-semibold text-slate-900 mb-4">Your Details</h3>
                {user ? (
                  <div className="bg-violet-50 rounded-xl p-4">
                    <p className="font-semibold text-violet-900">{user.firstName} {user.lastName}</p>
                    <p className="text-violet-700 text-sm">{user.email}</p>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-3">
                    <input required placeholder="First name" value={form.firstName} onChange={e => setForm({...form, firstName: e.target.value})} className="px-3 py-2.5 rounded-lg border border-slate-200 text-sm focus:outline-none focus:border-violet-500" />
                    <input required placeholder="Last name" value={form.lastName} onChange={e => setForm({...form, lastName: e.target.value})} className="px-3 py-2.5 rounded-lg border border-slate-200 text-sm focus:outline-none focus:border-violet-500" />
                    <input required type="email" placeholder="Email" value={form.email} onChange={e => setForm({...form, email: e.target.value})} className="px-3 py-2.5 rounded-lg border border-slate-200 text-sm focus:outline-none focus:border-violet-500" />
                    <input required type="tel" placeholder="Phone" value={form.phone} onChange={e => setForm({...form, phone: e.target.value})} className="px-3 py-2.5 rounded-lg border border-slate-200 text-sm focus:outline-none focus:border-violet-500" />
                  </div>
                )}
              </div>

              <button type="submit" disabled={submitting || !selectedService}
                className="w-full py-4 rounded-full bg-violet-600 text-white font-semibold hover:bg-violet-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 text-base">
                {submitting ? <><div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" /> Submitting…</> : <>Submit Request <ArrowRight className="w-5 h-5" /></>}
              </button>
            </form>

            {/* Price summary */}
            <aside className="lg:sticky lg:top-24 self-start space-y-4">
              <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
                <div className="bg-violet-600 text-white px-5 py-4">
                  <p className="text-violet-200 text-xs uppercase tracking-widest">Service Summary</p>
                  {selectedSvc ? (
                    <>
                      <p className="font-semibold mt-1">{selectedSvc.name}</p>
                      <p className="font-display text-2xl mt-1">GH₵{totalPrice.toLocaleString()}<span className="text-sm font-normal text-violet-200">/{selectedSvc.unit}</span></p>
                    </>
                  ) : (
                    <p className="text-violet-200 text-sm mt-1">Select a service to see pricing</p>
                  )}
                </div>
                {selectedSvc && (
                  <div className="p-5 text-sm space-y-2">
                    <div className="flex justify-between text-slate-600"><span>Category</span><span className="font-medium text-slate-900 capitalize">{activeCategory.replace("-", " ")}</span></div>
                    {isRepair && <div className="flex justify-between text-slate-600"><span>Priority</span><span className="font-medium capitalize">{urgency}</span></div>}
                    <div className="pt-3 border-t border-slate-100 bg-amber-50 rounded-xl p-3 text-xs text-amber-800 mt-2">
                      Final price confirmed after assessment. Complex repairs may vary.
                    </div>
                  </div>
                )}
              </div>

              {/* Contact card */}
              <div className="bg-white rounded-2xl border border-slate-200 p-5">
                <p className="font-semibold text-slate-900 mb-3">Quick Contact</p>
                <div className="space-y-2">
                  <a href="tel:+233261404904" className="flex items-center gap-3 text-sm text-slate-700 hover:text-violet-600 transition-colors"><Phone className="w-4 h-4 text-violet-600" /> 0261404904</a>
                  <a href="https://wa.me/233257664762" target="_blank" rel="noreferrer" className="flex items-center gap-3 text-sm text-slate-700 hover:text-emerald-600 transition-colors"><MessageCircle className="w-4 h-4 text-emerald-600" /> WhatsApp Us</a>
                  <a href="mailto:support@foundersfootsteps.com" className="flex items-center gap-3 text-sm text-slate-700 hover:text-blue-600 transition-colors"><Mail className="w-4 h-4 text-blue-600" /> Send Email</a>
                </div>
              </div>

              {/* TechFix contract link */}
              <div className="bg-slate-800 border border-slate-700 rounded-xl p-5 text-white">
                <Award className="w-6 h-6 text-violet-200 mb-2" />
                <p className="font-semibold mb-1">Enterprise Contracts</p>
                <p className="text-violet-200 text-xs mb-3">For ongoing maintenance agreements and bulk projects, we offer structured pricing from USD $3,000 / GH₵46,500.</p>
                <Link href="/contact" className="inline-flex items-center gap-1.5 text-xs font-semibold text-white hover:underline">Request Contract Info <ArrowRight className="w-3.5 h-3.5" /></Link>
              </div>
            </aside>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="bg-white border-t border-slate-100 py-16">
        <div className="container mx-auto px-4 max-w-2xl">
          <h2 className="font-display text-3xl text-slate-900 text-center mb-8">Frequently Asked Questions</h2>
          <div className="space-y-3">
            {FAQS.map((faq, i) => (
              <div key={i} className="border border-slate-200 rounded-2xl overflow-hidden">
                <button onClick={() => setOpenFaq(openFaq === i ? null : i)} className="w-full flex items-center justify-between px-5 py-4 text-left hover:bg-slate-50 transition-colors">
                  <p className="font-semibold text-slate-900 text-sm pr-4">{faq.q}</p>
                  {openFaq === i ? <ChevronUp className="w-5 h-5 text-violet-600 flex-shrink-0" /> : <ChevronDown className="w-5 h-5 text-slate-400 flex-shrink-0" />}
                </button>
                {openFaq === i && (
                  <div className="px-5 pb-4">
                    <p className="text-sm text-slate-600 leading-relaxed">{faq.a}</p>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
