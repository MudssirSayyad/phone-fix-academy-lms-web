import Link from 'next/link';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  FileText,
  Smartphone,
  Wrench,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { SafeImage } from '@/components/website/shared/SafeImage';
import { SectionHeading } from '@/components/website/shared/SectionHeading';
import { isPublishedPlayStoreUrl, isSafeAssetUrl } from '@/lib/security';
import type { WebsiteContent } from '@/types';

interface StudentAppSectionProps {
  content: WebsiteContent;
}

export function StudentAppSection({ content }: StudentAppSectionProps) {
  if (content.home.studentAppEnabled === false) return null;

  const validPlayStore = isPublishedPlayStoreUrl(content.home.playStoreUrl)
    ? content.home.playStoreUrl.trim()
    : null;
  const highlights = content.home.studentAppHighlights ?? [
    'Assigned course access',
    'Structured video lessons',
    'Course progress tracking',
    'Course study notes',
    'Brand-wise and model-wise Fault Findings resources',
    'Organized learning experience',
  ];
  const screenshots = (content.home.studentAppScreenshots ?? []).filter((s) =>
    isSafeAssetUrl(s.url)
  );
  const logoSrc = isSafeAssetUrl(content.company.logoUrl)
    ? content.company.logoUrl.trim()
    : '';

  return (
    <section className="site-section bg-[#EFF6FF] border-y border-blue-100">
      <div className="site-container grid items-center gap-12 lg:grid-cols-12">
        {/* Left: Copy & Feature List */}
        <div className="min-w-0 space-y-6 lg:col-span-7">
          <SectionHeading
            eyebrow="Android Student Application"
            title={
              content.home.appSectionTitle ||
              'Learn Anytime With the Phone Fix Academy Student App'
            }
            description={content.home.appSectionDescription}
          />

          <ul className="grid gap-3 sm:grid-cols-2">
            {highlights.map((item, idx) => (
              <li
                key={idx}
                className="flex items-start gap-2.5 rounded-xl border border-blue-100 bg-white px-4 py-3 text-sm font-medium text-[#0F172A]"
              >
                <CheckCircle2
                  className="mt-0.5 h-4 w-4 shrink-0 text-[#2563EB]"
                  aria-hidden="true"
                />
                <span>{item}</span>
              </li>
            ))}
          </ul>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            {validPlayStore ? (
              <Button
                size="lg"
                className="rounded-[8px] bg-[#0B1220] text-white hover:bg-[#172554]"
                asChild
              >
                <a
                  href={validPlayStore}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <Smartphone className="h-4 w-4" aria-hidden="true" />
                  Download on Google Play
                </a>
              </Button>
            ) : (
              <Button
                size="lg"
                className="rounded-[8px] bg-[#2563EB] text-white hover:bg-[#1D4ED8]"
                asChild
              >
                <Link href="/contact?subject=Android+Student+App+Access">
                  Contact for App Access
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </Button>
            )}

            <Button
              size="lg"
              variant="outline"
              className="rounded-[8px] border-slate-300 bg-white text-[#0F172A] hover:bg-slate-50"
              asChild
            >
              <Link href="/courses">Explore Courses</Link>
            </Button>
          </div>
        </div>

        {/* Right: Smartphone Frame Showcase (Screenshots if configured, otherwise clean static preview) */}
        <div className="flex min-w-0 justify-center lg:col-span-5">
          {screenshots.length > 0 ? (
            <div className="flex items-end justify-center gap-4">
              {screenshots.slice(0, 2).map((shot, idx) => (
                <div
                  key={shot.id}
                  className={`relative overflow-hidden rounded-[28px] border-[6px] border-[#0B1220] bg-[#0B1220] shadow-xl ${
                    idx === 0 ? 'w-52 sm:w-56' : 'hidden w-44 sm:block'
                  }`}
                >
                  <div className="aspect-[9/19] w-full overflow-hidden rounded-[22px] bg-white">
                    <SafeImage
                      src={shot.url}
                      alt={shot.altText || shot.caption}
                      fill
                      className="object-cover"
                    />
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="w-full max-w-[272px] rounded-[34px] border-[8px] border-[#0B1220] bg-white p-4 shadow-xl">
              <div className="mx-auto mb-4 h-1.5 w-16 rounded-full bg-slate-200" aria-hidden="true" />
              <div className="flex items-center gap-2.5 border-b border-slate-100 pb-3">
                {logoSrc ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={logoSrc}
                    alt={`${content.company.name} app icon`}
                    width={36}
                    height={36}
                    className="h-9 w-9 rounded-full border border-slate-200 object-cover"
                  />
                ) : null}
                <div>
                  <p className="font-heading text-xs font-bold text-[#0F172A]">
                    {content.company.name}
                  </p>
                  <p className="text-[11px] text-[#64748B]">Student Learning App</p>
                </div>
              </div>

              <div className="mt-4 space-y-2.5">
                <div className="rounded-xl border border-slate-200 bg-[#F5F7FA] p-3">
                  <div className="flex items-center gap-2 text-xs font-semibold text-[#0F172A]">
                    <BookOpen className="h-4 w-4 text-[#2563EB]" aria-hidden="true" />
                    My Assigned Courses
                  </div>
                  <p className="mt-1 text-[11px] text-[#64748B]">
                    Structured video modules for enrolled learners
                  </p>
                </div>
                <div className="rounded-xl border border-slate-200 bg-[#F5F7FA] p-3">
                  <div className="flex items-center gap-2 text-xs font-semibold text-[#0F172A]">
                    <FileText className="h-4 w-4 text-[#2563EB]" aria-hidden="true" />
                    Course Study Notes
                  </div>
                  <p className="mt-1 text-[11px] text-[#64748B]">
                    Reference PDF guides separated by course
                  </p>
                </div>
                <div className="rounded-xl border border-slate-200 bg-[#F5F7FA] p-3">
                  <div className="flex items-center gap-2 text-xs font-semibold text-[#0F172A]">
                    <Wrench className="h-4 w-4 text-[#2563EB]" aria-hidden="true" />
                    Fault Findings Library
                  </div>
                  <p className="mt-1 text-[11px] text-[#64748B]">
                    Brand &amp; model troubleshooting PDFs
                  </p>
                </div>
              </div>

              <p className="mt-4 text-center text-[10px] text-[#64748B]">
                Add actual app screenshots in Admin Website Content
              </p>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
