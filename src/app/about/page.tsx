import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Target, Lightbulb, Heart, CheckCircle } from "lucide-react";
import { db } from "@/db";
import { cmsContent } from "@/db/schema";
import { eq } from "drizzle-orm";

type CmsSection = { heading: string; body: string; image?: string };
type CmsData = {
  title: string;
  subtitle?: string;
  heroImage?: string;
  sections: CmsSection[];
};

type TeamMember = {
  name: string;
  role: string;
  image: string;
  bio: string;
};

// Parse team member — section.image upload takes priority, then Image: in body text
function parseTeamMember(section: CmsSection): TeamMember {
  const lines = section.body.split("\n");
  let role = "Team Member";
  let image = "/images/logo.svg";
  let bio = "";
  
  for (const line of lines) {
    if (line.startsWith("Role:")) role = line.replace("Role:", "").trim();
    else if (line.startsWith("Image:")) image = line.replace("Image:", "").trim();
    else if (line.startsWith("Bio:")) bio = line.replace("Bio:", "").trim();
    else if (bio && line.trim()) bio += " " + line.trim();
  }
  
  // Section-level image upload takes priority over body text Image: url
  if (section.image && section.image.length > 5) image = section.image;
  
  return { name: section.heading, role, image, bio };
}

function parseStat(section: CmsSection): { value: string; label: string } {
  return { value: section.heading, label: section.body };
}

async function getCms(slug: string): Promise<CmsData | null> {
  try {
    const [row] = await db.select().from(cmsContent).where(eq(cmsContent.slug, slug)).limit(1);
    if (row?.content) {
      const c = row.content as CmsData;
      if (c.title && c.sections) return c;
    }
  } catch { /* ignore */ }
  return null;
}

const defaultAbout: CmsData = {
  title: "About Founders & Footsteps",
  subtitle: "One platform, endless possibilities. We're redefining how you experience multiple services under one roof.",
  heroImage: "https://images.unsplash.com/photo-1522071820081-009f0129c71c?w=1920&q=80",
  sections: [
    { heading: "Our Story", body: "Founded with a vision to simplify life's complexities, Founders & Footsteps emerged from the realization that modern consumers need a unified platform for diverse services.\n\nWhat started as a small travel booking service has evolved into a comprehensive platform offering Car Rental, Car Sales, Catering & Events, Construction, Travel & Trips, Salon & Beauty services, Logistics, Tech Repairs, Graphic Design, and a thriving Marketplace.\n\nOur mission is simple: provide exceptional service across all verticals while maintaining the personal touch that makes every customer feel valued." },
    { heading: "Our Vision", body: "To build a world where nobody has to stress over finding reliable services. We want Founders & Footsteps to be the ultimate, all-in-one digital destination — one trusted brand that handles everything from foundation to finish." },
    { heading: "Customer First", body: "Every decision we make starts with our customers' needs and satisfaction. We listen, we adapt, and we deliver." },
    { heading: "Innovation", body: "We continuously evolve our platform to deliver cutting-edge solutions that make your life easier." },
    { heading: "Integrity", body: "Transparency and honesty form the foundation of all our relationships. No hidden fees, no surprises." },
  ],
};

const defaultTeam: CmsData = {
  title: "Leadership Team",
  subtitle: "Meet the visionaries behind Founders & Footsteps",
  sections: [
    // Only people we can actually name are listed. The previous version showed
    // three Unsplash stock portraits — including two generic "Leads" with no
    // real names — which presented strangers as staff. The Founder's real photo
    // replaces the stock image; the placeholder initial is shown until it's
    // uploaded (Admin → Branding → team image, or edit this section).
    { heading: "Mr. Phrimpong Kelvin", body: "Role: Founder & CEO\nBio: Visionary entrepreneur leading Founders & Footsteps — Apex Lifestyle Syndicate. Building the most ambitious multi-service platform in West Africa." },
  ],
};

const defaultStats = { title: "", subtitle: "", sections: [] as { heading: string; body: string }[] };

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "About Us — Founders & Footsteps | Our Story, Mission & Founder",
  description:
    "Who we are: the story behind Founders & Footsteps, Ghana's all-in-one service platform spanning construction, car rental, travel, logistics, tech repairs and marketplace.",
  alternates: { canonical: "/about" },
};

export default async function AboutPage() {
  const aboutData = (await getCms("about")) || defaultAbout;
  const teamData = (await getCms("team")) || defaultTeam;
  const statsData = (await getCms("stats")) || defaultStats;

  const team = teamData.sections.map(parseTeamMember);
  const stats = statsData.sections.map(parseStat);

  const storySection = aboutData.sections.find(s => s.heading.toLowerCase().includes("story"));
  const visionSection = aboutData.sections.find(s => s.heading.toLowerCase().includes("vision"));
  const valuesSections = aboutData.sections.filter(s => 
    !s.heading.toLowerCase().includes("story") && 
    !s.heading.toLowerCase().includes("vision")
  );

  return (
    <div className="min-h-screen bg-white">
      {/* Hero */}
      <section className="relative min-h-[500px] flex items-center">
        <div className="absolute inset-0 bg-cover bg-center" style={{ backgroundImage: `url('${aboutData.heroImage || defaultAbout.heroImage}')` }}>
          <div className="absolute inset-0 bg-gradient-to-b from-slate-900/70 via-slate-900/50 to-slate-900/70" />
        </div>
        <div className="relative z-10 container mx-auto px-4 text-center pt-24 pb-16">
          <h1 className="text-4xl md:text-5xl font-bold text-white mb-4">{aboutData.title}</h1>
          <p className="text-lg text-white/80 max-w-2xl mx-auto">{aboutData.subtitle}</p>
        </div>
      </section>

      {/* Story */}
      <section className="py-20 bg-white">
        <div className="container mx-auto px-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            <div>
              <h2 className="text-2xl font-bold text-slate-900 mb-5">{storySection?.heading || "Our Story"}</h2>
              {(storySection?.body || defaultAbout.sections[0].body).split("\n\n").map((para, i) => (
                <p key={i} className="text-slate-600 mb-4 leading-relaxed text-sm">{para}</p>
              ))}
            </div>
            <div className="relative">
              <img src={storySection?.image || aboutData.heroImage || defaultAbout.heroImage} alt="Our Team" className="rounded-3xl shadow-2xl w-full" />
            </div>
          </div>
        </div>
      </section>

      {/* Vision */}
      {visionSection && (
        <section className="py-16 bg-slate-900">
          <div className="container mx-auto px-4 text-center max-w-3xl">
            <h2 className="text-2xl font-bold text-white mb-4">{visionSection.heading}</h2>
            <p className="text-slate-300 text-lg leading-relaxed">{visionSection.body}</p>
          </div>
        </section>
      )}

      {/* Values */}
      {valuesSections.length > 0 && (
        <section className="py-16 bg-slate-50">
          <div className="container mx-auto px-4">
            <div className="text-center mb-10">
              <h2 className="text-2xl font-bold text-slate-900 mb-2">Our Core Values</h2>
              <p className="text-slate-500 text-sm max-w-xl mx-auto">The principles that guide everything we do</p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {valuesSections.slice(0, 3).map((section, index) => {
                const icons = [Target, Lightbulb, Heart];
                const Icon = icons[index % 3];
                return (
                  <div key={index} className="bg-white rounded-xl border border-slate-200 p-6">
                    <div className="w-10 h-10 rounded-lg bg-blue-50 border border-blue-100 flex items-center justify-center mb-4">
                      <Icon className="w-5 h-5 text-blue-600" />
                    </div>
                    <h3 className="text-base font-bold text-slate-900 mb-2">{section.heading}</h3>
                    <p className="text-slate-500 text-sm leading-relaxed">{section.body}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* Team */}
      <section className="py-20 bg-white">
        <div className="container mx-auto px-4">
          <div className="text-center mb-10">
              <h2 className="text-2xl font-bold text-slate-900 mb-2">{teamData.title}</h2>
              <p className="text-slate-500 text-sm max-w-xl mx-auto">{teamData.subtitle}</p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {team.map((member, index) => (
                <div key={index} className="bg-white rounded-xl border border-slate-200 overflow-hidden">
                  <div className="w-full aspect-square bg-slate-100 overflow-hidden">
                    <img
                      src={member.image}
                      alt={member.name}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="p-5">
                    <h3 className="text-base font-bold text-slate-900 mb-0.5">{member.name}</h3>
                    <p className="text-blue-600 text-sm font-medium mb-2">{member.role}</p>
                    {member.bio && <p className="text-xs text-slate-500 leading-relaxed">{member.bio}</p>}
                  </div>
                </div>
              ))}
            </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-16 bg-slate-50">
        <div className="container mx-auto px-4 text-center max-w-2xl">
          <h2 className="text-2xl font-bold text-slate-900 mb-3">Ready to get started?</h2>
          <p className="text-slate-500 text-sm mb-7">Join customers who trust Founders &amp; Footsteps for all their service needs.</p>
          <div className="flex flex-wrap justify-center gap-3">
            <Link href="/booking" className="px-6 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm flex items-center gap-2 transition-colors">
              Get Started <ArrowRight className="w-4 h-4" />
            </Link>
            <Link href="/contact" className="px-6 py-2.5 rounded-lg border border-slate-300 text-slate-700 text-sm font-semibold hover:bg-slate-100 transition-colors">
              Contact Us
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
