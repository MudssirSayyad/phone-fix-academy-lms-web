'use client';

import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { SectionHeading } from '@/components/website/shared/SectionHeading';
import { cn } from '@/lib/utils';
import type { FaqItem } from '@/types';

interface FaqAccordionProps {
  items: FaqItem[];
}

export function FaqAccordion({ items }: FaqAccordionProps) {
  const visible = items
    .filter((f) => f.enabled && f.question.trim() && f.answer.trim())
    .sort((a, b) => a.order - b.order);

  const [openId, setOpenId] = useState<string | null>(visible[0]?.id ?? null);

  if (visible.length === 0) return null;

  return (
    <section className="site-section bg-white">
      <div className="site-container max-w-4xl">
        <SectionHeading
          eyebrow="Common Questions"
          title="Frequently Asked Questions"
          description="Quick answers about courses, demo classes, and accessing the Phone Fix Academy Android student application."
          align="center"
        />

        <div className="mt-10 divide-y divide-slate-200 rounded-2xl border border-slate-200 bg-white">
          {visible.map((faq) => {
            const isOpen = openId === faq.id;
            const panelId = `faq-panel-${faq.id}`;
            const buttonId = `faq-btn-${faq.id}`;

            return (
              <div key={faq.id}>
                <h3>
                  <button
                    id={buttonId}
                    type="button"
                    aria-expanded={isOpen}
                    aria-controls={panelId}
                    onClick={() => setOpenId(isOpen ? null : faq.id)}
                    className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left font-heading text-base font-semibold text-[#0F172A] transition-colors hover:bg-[#F5F7FA] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#2563EB] sm:px-6 sm:py-5"
                  >
                    <span>{faq.question}</span>
                    <ChevronDown
                      className={cn(
                        'h-5 w-5 shrink-0 text-[#64748B] transition-transform duration-200',
                        isOpen && 'rotate-180 text-[#2563EB]'
                      )}
                      aria-hidden="true"
                    />
                  </button>
                </h3>
                <div
                  id={panelId}
                  role="region"
                  aria-labelledby={buttonId}
                  hidden={!isOpen}
                  className="px-5 pb-5 text-sm leading-relaxed text-[#475569] sm:px-6 sm:text-[15px]"
                >
                  {faq.answer}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
