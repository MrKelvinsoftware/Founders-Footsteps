import type { ReactNode } from "react";
import { ShieldCheck, Info } from "lucide-react";
import Reveal from "@/components/anim/Reveal";

export type PolicyItem = {
  term: string;
  detail: ReactNode;
};

type Props = {
  /** Small eyebrow above the heading. */
  eyebrow?: string;
  heading: string;
  intro?: string;
  items: PolicyItem[];
  /** Optional closing note (e.g. how a request is handled). */
  note?: ReactNode;
};

/**
 * Standard "what's included / what applies" panel used by the service pages.
 *
 * Exists so every service states its commercial terms in one consistent,
 * readable place instead of leaving deposit, cancellation and charge
 * conditions buried in body copy.
 */
export default function PolicySection({
  eyebrow = "Before you book",
  heading,
  intro,
  items,
  note,
}: Props) {
  return (
    <section className="border-t border-slate-200 bg-white">
      <div className="container mx-auto px-4 py-14">
        <Reveal variant="fade-up" className="mx-auto max-w-4xl">
          <div className="mb-8 text-center">
            <p className="mb-3 text-xs font-semibold uppercase tracking-[0.3em] text-amber-600">
              {eyebrow}
            </p>
            <h2 className="font-display text-2xl font-black tracking-tight text-slate-900 md:text-3xl">
              {heading}
            </h2>
            {intro && (
              <p className="mx-auto mt-3 max-w-2xl text-sm leading-relaxed text-slate-500 md:text-base">
                {intro}
              </p>
            )}
          </div>

          <dl className="grid gap-4 sm:grid-cols-2">
            {items.map((it) => (
              <div
                key={it.term}
                className="rounded-2xl border border-slate-200 bg-slate-50 p-5 transition-colors hover:border-amber-300 hover:bg-amber-50/40"
              >
                <dt className="flex items-center gap-2 text-sm font-bold text-slate-900">
                  <ShieldCheck className="h-4 w-4 shrink-0 text-amber-600" />
                  {it.term}
                </dt>
                <dd className="mt-1.5 text-sm leading-relaxed text-slate-600">{it.detail}</dd>
              </div>
            ))}
          </dl>

          {note && (
            <div className="mt-6 flex items-start gap-3 rounded-2xl border border-blue-200 bg-blue-50 p-5 text-sm leading-relaxed text-blue-900">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-blue-600" />
              <div>{note}</div>
            </div>
          )}
        </Reveal>
      </div>
    </section>
  );
}
