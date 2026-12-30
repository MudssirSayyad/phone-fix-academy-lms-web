import { Star } from 'lucide-react';
import { SectionHeading } from '@/components/website/shared/SectionHeading';
import type { Testimonial } from '@/types';

interface TestimonialsSectionProps {
  testimonials: Testimonial[];
}

export function TestimonialsSection({
  testimonials,
}: TestimonialsSectionProps) {
  const active = testimonials.filter((t) => t.isPublished).slice(0, 5);
  if (active.length === 0) return null;

  return (
    <section className="site-section bg-[#F5F7FA] border-t border-slate-200">
      <div className="site-container">
        <SectionHeading
          eyebrow="Student Feedback"
          title="What Our Learners Say"
          description="Feedback shared by Phone Fix Academy students."
          align="center"
        />

        <div
          className={
            active.length <= 2
              ? 'mt-10 grid gap-6 md:grid-cols-2'
              : 'mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-3'
          }
        >
          {active.map((item) => {
            const initials = item.studentName
              .trim()
              .split(/\s+/)
              .map((p) => p[0]?.toUpperCase() ?? '')
              .join('')
              .slice(0, 2);

            return (
              <article
                key={item.id}
                className="flex h-full flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6"
              >
                <div className="space-y-4">
                  <div
                    className="flex items-center gap-0.5 text-[#F59E0B]"
                    aria-label={`Rated ${item.rating} out of 5 stars`}
                  >
                    {Array.from({ length: Math.min(5, Math.max(1, item.rating)) }).map(
                      (_, starIdx) => (
                        <Star
                          key={starIdx}
                          className="h-4 w-4 fill-current"
                          aria-hidden="true"
                        />
                      )
                    )}
                  </div>
                  <p className="text-sm leading-relaxed text-[#475569] sm:text-[15px]">
                    &ldquo;{item.quote}&rdquo;
                  </p>
                </div>

                <div className="mt-6 flex items-center gap-3 border-t border-slate-100 pt-4">
                  <div
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#EFF6FF] font-heading text-xs font-bold text-[#2563EB]"
                    aria-hidden="true"
                  >
                    {initials || 'PF'}
                  </div>
                  <div className="min-w-0">
                    <p className="truncate font-heading text-sm font-semibold text-[#0F172A]">
                      {item.studentName}
                    </p>
                    <p className="truncate text-xs text-[#64748B]">
                      {[item.roleOrBatch, item.city].filter(Boolean).join(' • ')}
                    </p>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
