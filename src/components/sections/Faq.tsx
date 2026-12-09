"use client";

import { useState } from "react";
import { SectionLabel } from "@/components/ui/SectionLabel";
import { FAQS } from "@/lib/site";
import { trackEvent } from "@/lib/analytics";

// Local shape of one FAQ entry — mirrors the entries in the site FAQS list so
// extra per-page FAQs can be passed in without a named type export.
type Faq = { q: string; a: string };

export function Faq({ extraFaqs }: { extraFaqs?: Faq[] }) {
  const [open, setOpen] = useState<number | null>(0);
  const faqs: Faq[] = [...FAQS, ...(extraFaqs ?? [])];

  return (
    <section id="faq" className="scroll-mt-20 px-6 py-[88px]">
      <div className="mx-auto max-w-[720px]">
        <SectionLabel>FAQ</SectionLabel>
        <h2 className="mb-10 mt-3 text-3xl font-bold tracking-[-0.03em] text-ink">
          Questions answered
        </h2>

        <div>
          {faqs.map((item, i) => {
            const isOpen = open === i;
            return (
              <div key={item.q} className="border-b border-linesub py-5">
                <button
                  type="button"
                  onClick={() => {
                    setOpen(isOpen ? null : i);
                    if (!isOpen) trackEvent("faq_open", { question: item.q });
                  }}
                  aria-expanded={isOpen}
                  className="flex w-full items-start gap-3 text-left"
                >
                  <span className="mt-0.5 flex-shrink-0 text-xs font-bold text-iris">▸</span>
                  <span className="flex-1 text-[15px] font-semibold text-ink">{item.q}</span>
                  <span className="flex-shrink-0 text-muted">{isOpen ? "−" : "+"}</span>
                </button>
                {isOpen && (
                  <p className="mt-3 pl-[27px] text-sm leading-[1.7] text-muted">{item.a}</p>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
