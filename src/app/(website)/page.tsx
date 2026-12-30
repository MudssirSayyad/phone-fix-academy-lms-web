import type { Metadata } from 'next';
import Link from 'next/link';
import {
  ArrowRight,
  CheckCircle2,
  Cpu,
  FileText,
  Headphones,
  Layers,
  MessageCircle,
  Smartphone,
  TrendingUp,
  Wrench,
  Youtube,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { CourseCard } from '@/components/website/courses/CourseCard';
import { FaqAccordion } from '@/components/website/sections/FaqAccordion';
import { GallerySection } from '@/components/website/sections/GallerySection';
import { StudentAppSection } from '@/components/website/sections/StudentAppSection';
import { TestimonialsSection } from '@/components/website/sections/TestimonialsSection';
import { SafeImage } from '@/components/website/shared/SafeImage';
import { SectionHeading } from '@/components/website/shared/SectionHeading';
import { YouTubeFacade } from '@/components/website/shared/YouTubeFacade';
import {
  buildWhatsAppHref,
  getSafeYouTubeId,
  isSafeHttpUrl,
} from '@/lib/security';
import {
  getDemoCourseFromList,
  getServerPublicCourses,
  getServerPublishedTestimonials,
  getServerWebsiteContent,
  getSiteUrl,
} from '@/lib/server/publicData';

export const revalidate = 60;

export async function generateMetadata(): Promise<Metadata> {
  const content = await getServerWebsiteContent();
  const siteUrl = getSiteUrl();
  return {
    title: `${content.company.name} | ${content.company.tagline}`,
    description: content.company.shortDescription,
    alternates: { canonical: siteUrl },
    openGraph: {
      title: `${content.company.name} | ${content.company.tagline}`,
      description: content.company.shortDescription,
      url: siteUrl,
      siteName: content.company.name,
      type: 'website',
      images: [
        {
          url: `${siteUrl}/images/website/hero/hero-technician.jpg`,
          width: 1200,
          height: 675,
          alt: content.company.name,
        },
      ],
    },
  };
}

const ICON_MAP: Record<string, React.ComponentType<{ className?: string }>> = {
  Layers,
  TrendingUp,
  Cpu,
  FileText,
  Smartphone,
  Headphones,
};

export default async function HomePage() {
  const [content, courses, testimonials] = await Promise.all([
    getServerWebsiteContent(),
    getServerPublicCourses(),
    getServerPublishedTestimonials(),
  ]);

  const demoCourse = getDemoCourseFromList(courses);
  const featuredCandidates = courses.filter((c) => c.isFeatured);
  const featuredCourses = (
    featuredCandidates.length > 0 ? featuredCandidates : courses
  ).slice(0, 3);

  const heroHighlights = content.home.heroHighlights?.slice(0, 3) ?? [
    'Basic to Advanced Learning',
    'Practical Repairing Knowledge',
    'Structured Video Courses',
  ];

  const demoHref = demoCourse
    ? `/courses/${demoCourse.slug}`
    : '/contact?subject=Demo+Class+Booking';
  const demoButtonText = demoCourse?.priceLabel
    ? `Book Demo Class — ${demoCourse.priceLabel}`
    : 'Book Demo Class';

  const generalWhatsappHref = buildWhatsAppHref(
    content.social.whatsappUrl || content.contact.mobileNumber,
    'Hello Phone Fix Academy, I would like to know more about your mobile repairing courses.'
  );
  const demoWhatsappHref = buildWhatsAppHref(
    content.social.whatsappUrl || content.contact.mobileNumber,
    'Hello Phone Fix Academy, I would like to book a demo class. Please share the details.'
  );

  const hasValidPromoVideo =
    content.home.promoVideoEnabled !== false &&
    Boolean(getSafeYouTubeId(content.home.promoVideoUrl));
  const youtubeChannelUrl = isSafeHttpUrl(content.social.youtubeUrl)
    ? content.social.youtubeUrl.trim()
    : null;

  const learningAreas = content.home.learningAreas ?? [];
  const siteUrl = getSiteUrl();

  const orgJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'EducationalOrganization',
    name: content.company.name,
    description: content.company.shortDescription,
    url: siteUrl,
    ...(content.contact.mobileNumber
      ? { telephone: content.contact.mobileNumber }
      : {}),
    ...(content.contact.email ? { email: content.contact.email } : {}),
    ...(content.contact.address
      ? {
          address: {
            '@type': 'PostalAddress',
            streetAddress: content.contact.address,
          },
        }
      : {}),
    sameAs: [youtubeChannelUrl, isSafeHttpUrl(content.social.instagramUrl) ? content.social.instagramUrl.trim() : null].filter(
      Boolean
    ),
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(orgJsonLd).replace(/</g, '\\u003c'),
        }}
      />

      {/* Section 1: Clean Admission-Focused Hero (Dark Navy + Realistic Photo) */}
      <section className="bg-[#0B1220] text-white">
        <div className="site-container grid items-center gap-10 py-12 sm:py-16 lg:grid-cols-12 lg:gap-12 lg:py-20">
          <div className="min-w-0 space-y-6 lg:col-span-6">
            <p className="inline-block rounded-full border border-amber-400/30 bg-[#F59E0B]/10 px-3.5 py-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#F59E0B]">
              {content.home.heroLabel || 'PROFESSIONAL MOBILE REPAIRING TRAINING'}
            </p>

            <h1 className="font-heading text-[clamp(2.15rem,4.5vw,3.5rem)] font-extrabold leading-[1.08] tracking-tight text-white">
              {content.home.heroHeading}
            </h1>

            <p className="max-w-xl text-[15px] leading-relaxed text-slate-300 sm:text-[17px]">
              {content.home.heroDescription}
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Button
                size="lg"
                className="min-h-[46px] rounded-[8px] bg-[#2563EB] px-6 text-white hover:bg-[#1D4ED8]"
                asChild
              >
                <Link href={content.home.ctaLink || '/courses'}>
                  {content.home.ctaText || 'Explore Courses'}
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </Button>

              <Button
                size="lg"
                variant="outline"
                className="min-h-[46px] rounded-[8px] border-slate-600 bg-transparent px-5 text-white hover:border-white hover:bg-white/10 hover:text-white"
                asChild
              >
                <Link href={demoHref}>{demoButtonText}</Link>
              </Button>

              {generalWhatsappHref ? (
                <a
                  href={generalWhatsappHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[44px] items-center gap-1.5 px-2 text-sm font-semibold text-emerald-400 transition-colors hover:text-emerald-300"
                >
                  <MessageCircle className="h-4 w-4" aria-hidden="true" />
                  WhatsApp
                </a>
              ) : null}
            </div>

            {heroHighlights.length > 0 ? (
              <ul className="flex flex-wrap gap-x-6 gap-y-2.5 border-t border-slate-800 pt-5 text-sm text-slate-200">
                {heroHighlights.map((point, idx) => (
                  <li key={idx} className="inline-flex items-center gap-2">
                    <CheckCircle2
                      className="h-4 w-4 shrink-0 text-[#F59E0B]"
                      aria-hidden="true"
                    />
                    <span>{point}</span>
                  </li>
                ))}
              </ul>
            ) : null}
          </div>

          <div className="min-w-0 lg:col-span-6">
            <div className="relative aspect-[16/10] w-full overflow-hidden rounded-2xl border border-slate-800 bg-slate-900 shadow-2xl">
              <SafeImage
                src={content.home.heroImageUrl}
                alt="Technician inspecting and repairing a smartphone motherboard under a stereo microscope"
                fill
                priority
                className="object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Section 2: Academy Introduction */}
      <section className="site-section bg-white">
        <div className="site-container grid items-center gap-10 lg:grid-cols-12 lg:gap-14">
          <div className="min-w-0 lg:col-span-6">
            <div className="relative aspect-[16/10] w-full overflow-hidden rounded-2xl border border-slate-200 bg-slate-100">
              <SafeImage
                src={
                  content.about.aboutImageUrl ||
                  '/images/website/about/about-classroom.jpg'
                }
                alt="Students learning smartphone repairing at organized workstations"
                fill
                className="object-cover"
              />
            </div>
          </div>

          <div className="min-w-0 space-y-5 lg:col-span-6">
            <SectionHeading
              eyebrow={`About ${content.company.name}`}
              title={
                content.about.heading || 'Build Real Skills in Mobile Repairing'
              }
              description={content.company.fullDescription}
            />

            <ul className="space-y-2.5 pt-1">
              {content.company.highlights.slice(0, 4).map((item, idx) => (
                <li
                  key={idx}
                  className="flex items-start gap-2.5 text-sm leading-relaxed text-[#475569] sm:text-[15px]"
                >
                  <CheckCircle2
                    className="mt-0.5 h-4 w-4 shrink-0 text-[#2563EB]"
                    aria-hidden="true"
                  />
                  <span>{item}</span>
                </li>
              ))}
            </ul>

            <div className="pt-2">
              <Button
                variant="outline"
                size="lg"
                className="rounded-[8px] border-slate-300 text-[#0F172A] hover:border-[#2563EB] hover:bg-[#EFF6FF] hover:text-[#2563EB]"
                asChild
              >
                <Link href="/about">
                  Learn More
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* Section 3: Featured Courses */}
      <section className="site-section bg-[#F5F7FA] border-y border-slate-200">
        <div className="site-container">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <SectionHeading
              eyebrow="Our Courses"
              title="Featured Mobile Repairing Courses"
              description="Structured training tracks designed for beginners starting from zero and technicians advancing to chip-level diagnostics."
            />
            <Button
              variant="outline"
              className="w-fit rounded-[8px] border-slate-300 bg-white text-[#0F172A] hover:border-[#2563EB] hover:text-[#2563EB]"
              asChild
            >
              <Link href="/courses">
                View All Courses
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </Button>
          </div>

          {featuredCourses.length > 0 ? (
            <div className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {featuredCourses.map((course) => (
                <CourseCard key={course.id} course={course} />
              ))}
            </div>
          ) : (
            <p className="mt-8 rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-[#64748B]">
              New courses are being prepared. Contact us for upcoming admission details.
            </p>
          )}
        </div>
      </section>

      {/* Section 4: What You Will Learn (Editorial Alternating Showcase) */}
      {learningAreas.length > 0 ? (
        <section className="site-section bg-white">
          <div className="site-container">
            <SectionHeading
              eyebrow="Curriculum Focus"
              title="What You Will Learn"
              description="Core technical areas covered across Phone Fix Academy's mobile repairing courses."
            />

            <div className="mt-10 grid gap-8 lg:grid-cols-2">
              {learningAreas.map((area, idx) => (
                <div
                  key={area.id}
                  className="grid overflow-hidden rounded-2xl border border-slate-200 bg-white sm:grid-cols-5"
                >
                  <div className="relative min-w-0 aspect-[16/10] bg-slate-100 sm:col-span-2 sm:aspect-auto sm:min-h-[190px]">
                    <SafeImage
                      src={area.imageUrl}
                      alt={area.title}
                      fill
                      className="object-cover"
                    />
                  </div>
                  <div className="flex min-w-0 flex-col justify-center p-5 sm:col-span-3 sm:p-6">
                    <span className="text-xs font-semibold uppercase tracking-wider text-[#2563EB]">
                      0{idx + 1}
                    </span>
                    <h3 className="mt-1 font-heading text-lg font-bold text-[#0F172A]">
                      {area.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-[#475569]">
                      {area.description}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      ) : null}

      {/* Section 5: Why Choose Phone Fix Academy? */}
      <section className="site-section bg-[#F5F7FA] border-t border-slate-200">
        <div className="site-container">
          <SectionHeading
            eyebrow="Why Choose Us"
            title={`Why Choose ${content.company.name}?`}
            description="Practical, structured mobile repairing education without unnecessary hype or confusing jargon."
          />

          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {content.home.whyChooseUs.map((item, idx) => {
              const Icon = ICON_MAP[item.icon] ?? Wrench;
              return (
                <div
                  key={idx}
                  className="rounded-2xl border border-slate-200 bg-white p-6"
                >
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#EFF6FF] text-[#2563EB]">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <h3 className="mt-4 font-heading text-lg font-semibold text-[#0F172A]">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#475569]">
                    {item.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Section 6: Training & Equipment Gallery */}
      <GallerySection items={content.gallery ?? []} />

      {/* Section 7: Academy Promotional Video (Auto-hidden when no valid YouTube URL) */}
      {hasValidPromoVideo ? (
        <section className="site-section bg-white">
          <div className="site-container grid items-center gap-10 lg:grid-cols-12">
            <div className="min-w-0 lg:col-span-7">
              <YouTubeFacade
                videoUrl={content.home.promoVideoUrl}
                title={
                  content.home.promoVideoHeading ||
                  `${content.company.name} Introduction Video`
                }
              />
            </div>
            <div className="min-w-0 space-y-4 lg:col-span-5">
              <SectionHeading
                eyebrow="Academy Video"
                title={
                  content.home.promoVideoHeading ||
                  `Inside ${content.company.name}`
                }
                description={content.home.promoVideoDescription}
              />
              {youtubeChannelUrl ? (
                <Button
                  variant="outline"
                  className="rounded-[8px] border-slate-300 text-[#0F172A] hover:border-[#2563EB] hover:text-[#2563EB]"
                  asChild
                >
                  <a
                    href={youtubeChannelUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <Youtube className="h-4 w-4 text-red-600" aria-hidden="true" />
                    Visit YouTube Channel
                  </a>
                </Button>
              ) : null}
            </div>
          </div>
        </section>
      ) : null}

      {/* Section 8: Android Student Application */}
      <StudentAppSection content={content} />

      {/* Section 9: Student Testimonials (max 5, auto-hidden if empty) */}
      <TestimonialsSection testimonials={testimonials} />

      {/* Section 10: Frequently Asked Questions */}
      <FaqAccordion items={content.faqs ?? []} />

      {/* Section 11: Admission Call-to-Action */}
      <section className="bg-[#0B1220] py-16 text-white lg:py-20">
        <div className="site-container flex flex-col items-center justify-between gap-8 text-center lg:flex-row lg:text-left">
          <div className="max-w-xl space-y-3">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#F59E0B]">
              Admissions &amp; Enquiries
            </p>
            <h2 className="font-heading text-[clamp(1.75rem,3vw,2.5rem)] font-bold leading-tight text-white">
              Start Your Mobile Repairing Journey
            </h2>
            <p className="text-[15px] leading-relaxed text-slate-300 sm:text-base">
              Explore our courses or contact {content.company.name} to learn more about admission and demo classes.
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3">
            <Button
              size="lg"
              className="min-h-[46px] rounded-[8px] bg-[#2563EB] px-6 text-white hover:bg-[#1D4ED8]"
              asChild
            >
              <Link href={demoHref}>
                Book Demo Class
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </Button>
            <Button
              size="lg"
              variant="outline"
              className="min-h-[46px] rounded-[8px] border-slate-600 bg-transparent px-6 text-white hover:border-white hover:bg-white/10 hover:text-white"
              asChild
            >
              <Link href="/contact">Contact Us</Link>
            </Button>
            {demoWhatsappHref ? (
              <Button
                size="lg"
                className="min-h-[46px] rounded-[8px] bg-[#16A34A] px-6 text-white hover:bg-[#15803D]"
                asChild
              >
                <a
                  href={demoWhatsappHref}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <MessageCircle className="h-4 w-4" aria-hidden="true" />
                  WhatsApp Us
                </a>
              </Button>
            ) : null}
          </div>
        </div>
      </section>
    </>
  );
}
