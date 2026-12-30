import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import {
  ArrowLeft,
  CheckCircle2,
  ChevronRight,
  Clock,
  Lock,
  MessageCircle,
  MonitorPlay,
  Smartphone,
  User,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { CourseCard } from '@/components/website/courses/CourseCard';
import { SafeImage } from '@/components/website/shared/SafeImage';
import { buildWhatsAppHref } from '@/lib/security';
import {
  getServerPublicCourseBySlug,
  getServerPublicCourses,
  getServerWebsiteContent,
  getSiteUrl,
} from '@/lib/server/publicData';

export const revalidate = 60;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const course = await getServerPublicCourseBySlug(slug);
  if (!course) {
    return {
      title: 'Course Not Found',
      robots: { index: false, follow: false },
    };
  }
  const siteUrl = getSiteUrl();
  const canonical = `${siteUrl}/courses/${course.slug}`;
  return {
    title: course.title,
    description: course.shortDescription,
    alternates: { canonical },
    openGraph: {
      title: course.title,
      description: course.shortDescription,
      url: canonical,
      type: 'article',
      images: course.thumbnailUrl
        ? [
            {
              url: course.thumbnailUrl.startsWith('http')
                ? course.thumbnailUrl
                : `${siteUrl}${course.thumbnailUrl}`,
              alt: course.title,
            },
          ]
        : undefined,
    },
  };
}

export default async function CourseDetailsPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [course, allCourses, content] = await Promise.all([
    getServerPublicCourseBySlug(slug),
    getServerPublicCourses(),
    getServerWebsiteContent(),
  ]);

  if (!course) {
    notFound();
  }

  const relatedCourses = allCourses
    .filter((c) => c.id !== course.id)
    .slice(0, 3);

  const whatsappMessage = course.isDemoCourse
    ? 'Hello Phone Fix Academy, I would like to book a demo class. Please share the details.'
    : `Hello Phone Fix Academy, I am interested in ${course.title}. Please share the course and admission details.`;

  const whatsappHref = buildWhatsAppHref(
    content.social.whatsappUrl || content.contact.mobileNumber,
    whatsappMessage
  );

  const enquiryHref = `/contact?course=${encodeURIComponent(course.title)}`;
  const siteUrl = getSiteUrl();

  const jsonLd = [
    {
      '@context': 'https://schema.org',
      '@type': 'Course',
      name: course.title,
      description: course.shortDescription,
      provider: {
        '@type': 'Organization',
        name: content.company.name,
        sameAs: siteUrl,
      },
      courseMode: course.learningMode || 'Online via Android App',
    },
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        {
          '@type': 'ListItem',
          position: 1,
          name: 'Home',
          item: siteUrl,
        },
        {
          '@type': 'ListItem',
          position: 2,
          name: 'Courses',
          item: `${siteUrl}/courses`,
        },
        {
          '@type': 'ListItem',
          position: 3,
          name: course.title,
          item: `${siteUrl}/courses/${course.slug}`,
        },
      ],
    },
  ];

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c'),
        }}
      />

      {/* Breadcrumb Bar */}
      <div className="border-b border-slate-200 bg-[#F5F7FA]">
        <div className="site-container flex flex-wrap items-center justify-between gap-2 py-3.5 text-xs text-[#64748B]">
          <nav
            aria-label="Breadcrumb"
            className="flex min-w-0 flex-1 flex-wrap items-center gap-1.5"
          >
            <Link href="/" className="shrink-0 transition-colors hover:text-[#2563EB]">
              Home
            </Link>
            <ChevronRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <Link href="/courses" className="shrink-0 transition-colors hover:text-[#2563EB]">
              Courses
            </Link>
            <ChevronRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span className="min-w-0 truncate text-[#0F172A] font-medium">
              {course.title}
            </span>
          </nav>

          <Link
            href="/courses"
            className="inline-flex shrink-0 items-center gap-1 font-medium text-[#2563EB] hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            All Courses
          </Link>
        </div>
      </div>

      {/* Main Content + Sticky Enquiry Card */}
      <section className="site-section bg-white">
        <div className="site-container grid gap-10 lg:grid-cols-12">
          {/* Left: Details */}
          <div className="min-w-0 space-y-8 lg:col-span-8">
            <div className="relative aspect-video w-full overflow-hidden rounded-2xl border border-slate-200 bg-slate-100">
              <SafeImage
                src={course.thumbnailUrl}
                alt={course.title}
                fill
                priority
                className="object-cover"
              />
            </div>

            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                {course.isDemoCourse ? (
                  <span className="rounded-md bg-[#F59E0B] px-2.5 py-1 text-xs font-bold uppercase tracking-wide text-[#0B1220]">
                    Demo Class
                  </span>
                ) : null}
                <span className="rounded-full bg-[#EFF6FF] px-3 py-1 text-xs font-semibold text-[#2563EB]">
                  {course.level}
                </span>
                {course.category ? (
                  <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-[#475569]">
                    {course.category}
                  </span>
                ) : null}
              </div>

              <h1 className="break-words font-heading text-[clamp(1.75rem,3.5vw,2.65rem)] font-bold leading-[1.15] tracking-tight text-[#0F172A]">
                {course.title}
              </h1>

              <p className="break-words text-[15px] leading-relaxed text-[#475569] sm:text-base">
                {course.fullDescription}
              </p>
            </div>

            {/* Learning Outcomes */}
            {course.learningOutcomes && course.learningOutcomes.length > 0 ? (
              <div className="rounded-2xl border border-slate-200 bg-[#F5F7FA] p-6">
                <h2 className="font-heading text-xl font-bold text-[#0F172A]">
                  What You Will Learn
                </h2>
                <ul className="mt-4 space-y-2.5">
                  {course.learningOutcomes.map((outcome, idx) => (
                    <li
                      key={idx}
                      className="flex items-start gap-2.5 text-sm leading-relaxed text-[#475569] sm:text-[15px]"
                    >
                      <CheckCircle2
                        className="mt-0.5 h-4 w-4 shrink-0 text-[#2563EB]"
                        aria-hidden="true"
                      />
                      <span>{outcome}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}

            {/* Suitable Audience */}
            {course.suitableAudience ? (
              <div className="rounded-2xl border border-slate-200 bg-white p-6">
                <h2 className="font-heading text-lg font-bold text-[#0F172A]">
                  Who This Course Is For
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-[#475569] sm:text-[15px]">
                  {course.suitableAudience}
                </p>
              </div>
            ) : null}

            {/* Public-Safe Syllabus (Titles & duration only — never private links) */}
            <div className="rounded-2xl border border-slate-200 bg-white p-6">
              <div className="space-y-1">
                <h2 className="font-heading text-xl font-bold text-[#0F172A]">
                  Course Syllabus
                </h2>
                <p className="text-sm text-[#64748B]">
                  Enrolled students access all video lessons and study notes inside the Phone Fix Academy Android app.
                </p>
              </div>

              {course.folders.length > 0 ? (
                <div className="mt-6 space-y-4">
                  {course.folders.map((folder) => (
                    <div
                      key={folder.id}
                      className="overflow-hidden rounded-xl border border-slate-200"
                    >
                      <div className="border-b border-slate-200 bg-[#F5F7FA] px-4 py-3">
                        <h3 className="font-heading text-sm font-bold text-[#0F172A] sm:text-base">
                          {folder.title}
                        </h3>
                        {folder.description ? (
                          <p className="mt-0.5 text-xs text-[#64748B]">
                            {folder.description}
                          </p>
                        ) : null}
                      </div>

                      {folder.lessons.length > 0 ? (
                        <ul className="divide-y divide-slate-100">
                          {folder.lessons.map((lesson, idx) => (
                            <li
                              key={`${folder.id}-${lesson.sequenceOrder}-${idx}`}
                              className="flex items-center justify-between gap-3 px-4 py-3 text-sm"
                            >
                              <div className="flex min-w-0 flex-1 items-start gap-2.5 text-[#0F172A]">
                                <Lock
                                  className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#64748B]"
                                  aria-hidden="true"
                                />
                                <span className="min-w-0 break-words leading-snug">
                                  {lesson.title}
                                </span>
                              </div>
                              {lesson.durationMinutes > 0 ? (
                                <span className="shrink-0 text-xs text-[#64748B]">
                                  {lesson.durationMinutes} min
                                </span>
                              ) : null}
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className="px-4 py-3 text-xs text-[#64748B]">
                          Curriculum topics will be shared during admission.
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              ) : course.lessonTitles.length > 0 ? (
                <ul className="mt-5 divide-y divide-slate-100 rounded-xl border border-slate-200">
                  {course.lessonTitles.map((lesson, idx) => (
                    <li
                      key={idx}
                      className="flex items-center justify-between gap-3 px-4 py-3 text-sm"
                    >
                      <span className="flex min-w-0 flex-1 items-start gap-2.5 text-[#0F172A]">
                        <Lock
                          className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#64748B]"
                          aria-hidden="true"
                        />
                        <span className="min-w-0 break-words leading-snug">
                          {lesson.title}
                        </span>
                      </span>
                      {lesson.durationMinutes > 0 ? (
                        <span className="shrink-0 text-xs text-[#64748B]">
                          {lesson.durationMinutes} min
                        </span>
                      ) : null}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-4 text-sm text-[#64748B]">
                  Contact our admissions team for the detailed syllabus outline.
                </p>
              )}
            </div>
          </div>

          {/* Right: Compact Sticky Enquiry Card */}
          <aside className="min-w-0 lg:col-span-4">
            <div className="sticky top-24 space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              {course.priceLabel ? (
                <div className="border-b border-slate-100 pb-4">
                  <p className="text-xs font-medium uppercase tracking-wider text-[#64748B]">
                    {course.isDemoCourse ? 'Demo Class Fee' : 'Course Fee'}
                  </p>
                  <p className="mt-1 font-heading text-3xl font-extrabold text-[#0F172A]">
                    {course.priceLabel}
                  </p>
                </div>
              ) : null}

              <dl className="space-y-3 text-sm">
                <div className="flex items-center justify-between gap-3">
                  <dt className="inline-flex items-center gap-2 text-[#64748B]">
                    <User className="h-4 w-4 text-[#2563EB]" aria-hidden="true" />
                    Instructor
                  </dt>
                  <dd className="text-right font-medium text-[#0F172A]">
                    {course.instructorName}
                  </dd>
                </div>
                {course.durationLabel ? (
                  <div className="flex items-center justify-between gap-3">
                    <dt className="inline-flex items-center gap-2 text-[#64748B]">
                      <Clock className="h-4 w-4 text-[#2563EB]" aria-hidden="true" />
                      Duration
                    </dt>
                    <dd className="text-right font-medium text-[#0F172A]">
                      {course.durationLabel}
                    </dd>
                  </div>
                ) : null}
                {course.learningMode ? (
                  <div className="flex items-center justify-between gap-3">
                    <dt className="inline-flex items-center gap-2 text-[#64748B]">
                      <MonitorPlay
                        className="h-4 w-4 text-[#2563EB]"
                        aria-hidden="true"
                      />
                      Format
                    </dt>
                    <dd className="text-right font-medium text-[#0F172A]">
                      {course.learningMode}
                    </dd>
                  </div>
                ) : null}
              </dl>

              <div className="space-y-2.5 pt-2">
                {whatsappHref ? (
                  <Button
                    size="lg"
                    className="w-full min-h-[46px] rounded-[8px] bg-[#16A34A] text-white hover:bg-[#15803D]"
                    asChild
                  >
                    <a
                      href={whatsappHref}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <MessageCircle className="h-4 w-4" aria-hidden="true" />
                      {course.isDemoCourse
                        ? 'Book Demo on WhatsApp'
                        : 'Enquire on WhatsApp'}
                    </a>
                  </Button>
                ) : null}

                <Button
                  size="lg"
                  className="w-full min-h-[46px] rounded-[8px] bg-[#2563EB] text-white hover:bg-[#1D4ED8]"
                  asChild
                >
                  <Link href={enquiryHref}>Send Admission Enquiry</Link>
                </Button>
              </div>

              <div className="rounded-xl bg-[#EFF6FF] p-3.5 text-xs leading-relaxed text-[#1E3A8A]">
                <p className="inline-flex items-center gap-1.5 font-semibold">
                  <Smartphone className="h-3.5 w-3.5" aria-hidden="true" />
                  How Course Access Works
                </p>
                <p className="mt-1">
                  Enrolled learners receive course access inside the Phone Fix Academy Android application.
                </p>
              </div>
            </div>
          </aside>
        </div>
      </section>

      {/* Related Courses */}
      {relatedCourses.length > 0 ? (
        <section className="site-section bg-[#F5F7FA] border-t border-slate-200">
          <div className="site-container">
            <h2 className="font-heading text-2xl font-bold text-[#0F172A]">
              Explore More Courses
            </h2>
            <div className="mt-6 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {relatedCourses.map((item) => (
                <CourseCard key={item.id} course={item} />
              ))}
            </div>
          </div>
        </section>
      ) : null}
    </>
  );
}
