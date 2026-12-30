import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight, CheckCircle2, Compass, Target } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { GallerySection } from '@/components/website/sections/GallerySection';
import { StudentAppSection } from '@/components/website/sections/StudentAppSection';
import { PageBanner } from '@/components/website/shared/PageBanner';
import { SafeImage } from '@/components/website/shared/SafeImage';
import { SectionHeading } from '@/components/website/shared/SectionHeading';
import { getServerWebsiteContent, getSiteUrl } from '@/lib/server/publicData';

export const revalidate = 60;

export async function generateMetadata(): Promise<Metadata> {
  const content = await getServerWebsiteContent();
  const siteUrl = getSiteUrl();
  return {
    title: 'About Us',
    description: content.about.description || content.company.shortDescription,
    alternates: { canonical: `${siteUrl}/about` },
  };
}

export default async function AboutPage() {
  const content = await getServerWebsiteContent();
  const learningAreas = content.home.learningAreas ?? [];

  return (
    <>
      <PageBanner
        eyebrow="About Our Institute"
        title={`About ${content.company.name}`}
        description={content.company.shortDescription}
        imageUrl={
          content.about.aboutImageUrl ||
          '/images/website/about/about-classroom.jpg'
        }
        imageAlt={`${content.company.name} training lab`}
        breadcrumbs={[
          { label: 'Home', href: '/' },
          { label: 'About Us' },
        ]}
      />

      {/* Introduction & Background */}
      <section className="site-section bg-white">
        <div className="site-container grid items-center gap-10 lg:grid-cols-12 lg:gap-14">
          <div className="min-w-0 space-y-5 lg:col-span-6">
            <SectionHeading
              eyebrow="Who We Are"
              title={
                content.about.heading || 'Focused on Real Mobile Repairing Skills'
              }
              description={content.company.fullDescription}
            />
            <p className="text-[15px] leading-relaxed text-[#475569]">
              {content.about.description}
            </p>
            <ul className="space-y-2.5 pt-2">
              {content.about.highlights.map((item, idx) => (
                <li
                  key={idx}
                  className="flex items-start gap-2.5 text-sm leading-relaxed text-[#475569]"
                >
                  <CheckCircle2
                    className="mt-0.5 h-4 w-4 shrink-0 text-[#2563EB]"
                    aria-hidden="true"
                  />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="min-w-0 lg:col-span-6">
            <div className="relative aspect-[16/10] w-full overflow-hidden rounded-2xl border border-slate-200 bg-slate-100">
              <SafeImage
                src={
                  content.about.aboutImageUrl ||
                  '/images/website/about/about-classroom.jpg'
                }
                alt="Mobile repairing training environment"
                fill
                className="object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Mission & Vision */}
      <section className="site-section bg-[#F5F7FA] border-y border-slate-200">
        <div className="site-container grid gap-6 md:grid-cols-2">
          <div className="rounded-2xl border border-slate-200 bg-white p-7 sm:p-8">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#EFF6FF] text-[#2563EB]">
              <Target className="h-5 w-5" aria-hidden="true" />
            </div>
            <h2 className="mt-5 font-heading text-2xl font-bold text-[#0F172A]">
              Our Mission
            </h2>
            <p className="mt-3 text-[15px] leading-relaxed text-[#475569]">
              {content.about.mission || content.company.mission}
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-7 sm:p-8">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#FEF3C7] text-[#B45309]">
              <Compass className="h-5 w-5" aria-hidden="true" />
            </div>
            <h2 className="mt-5 font-heading text-2xl font-bold text-[#0F172A]">
              Our Vision
            </h2>
            <p className="mt-3 text-[15px] leading-relaxed text-[#475569]">
              {content.about.vision || content.company.vision}
            </p>
          </div>
        </div>
      </section>

      {/* Teaching Approach / What We Offer */}
      <section className="site-section bg-white">
        <div className="site-container">
          <SectionHeading
            eyebrow="How We Train"
            title="Teaching & Learning Approach"
            description="Every topic is arranged so learners understand tools, safety, diagnostics, and troubleshooting step by step."
          />

          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {content.about.whatWeOffer.map((item, idx) => (
              <div
                key={idx}
                className="rounded-2xl border border-slate-200 bg-[#F5F7FA] p-6"
              >
                <span className="font-heading text-xs font-bold uppercase tracking-wider text-[#2563EB]">
                  Step 0{idx + 1}
                </span>
                <h3 className="mt-2 font-heading text-lg font-bold text-[#0F172A]">
                  {item.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#475569]">
                  {item.description}
                </p>
              </div>
            ))}
          </div>

          {learningAreas.length > 0 ? (
            <div className="mt-12 rounded-2xl border border-slate-200 bg-white p-6 sm:p-8">
              <h3 className="font-heading text-xl font-bold text-[#0F172A]">
                Core Mobile Repairing Learning Areas
              </h3>
              <ul className="mt-5 grid gap-3 sm:grid-cols-2">
                {learningAreas.map((area) => (
                  <li
                    key={area.id}
                    className="flex items-start gap-2.5 text-sm text-[#475569]"
                  >
                    <CheckCircle2
                      className="mt-0.5 h-4 w-4 shrink-0 text-[#2563EB]"
                      aria-hidden="true"
                    />
                    <span>
                      <strong className="text-[#0F172A]">{area.title}:</strong>{' '}
                      {area.description}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </div>
      </section>

      {/* Gallery */}
      <GallerySection items={content.gallery ?? []} />

      {/* Student App Overview */}
      <StudentAppSection content={content} />

      {/* Admission CTA */}
      <section className="bg-[#0B1220] py-14 text-white">
        <div className="site-container flex flex-col items-start justify-between gap-6 sm:flex-row sm:items-center">
          <div>
            <h2 className="font-heading text-2xl font-bold sm:text-3xl">
              Explore Our Courses
            </h2>
            <p className="mt-1 text-sm text-slate-300 sm:text-base">
              Browse available tracks or reach out to our team for guidance.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Button
              size="lg"
              className="rounded-[8px] bg-[#2563EB] text-white hover:bg-[#1D4ED8]"
              asChild
            >
              <Link href="/courses">
                View Courses
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </Button>
            <Button
              size="lg"
              variant="outline"
              className="rounded-[8px] border-slate-600 bg-transparent text-white hover:border-white hover:bg-white/10 hover:text-white"
              asChild
            >
              <Link href="/contact">Contact Us</Link>
            </Button>
          </div>
        </div>
      </section>
    </>
  );
}
