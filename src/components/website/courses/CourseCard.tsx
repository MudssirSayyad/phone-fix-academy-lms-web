import Link from 'next/link';
import { ArrowRight, Clock, MonitorPlay } from 'lucide-react';
import { SafeImage } from '@/components/website/shared/SafeImage';
import type { PublicCourseSummary } from '@/types';

interface CourseCardProps {
  course: PublicCourseSummary;
}

export function CourseCard({ course }: CourseCardProps) {
  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white transition-all duration-200 hover:-translate-y-0.5 hover:border-blue-200 hover:shadow-md">
      <Link
        href={`/courses/${course.slug}`}
        className="relative block aspect-video w-full overflow-hidden bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]"
      >
        <SafeImage
          src={course.thumbnailUrl}
          alt={course.title}
          fill
          className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
        />
        <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
          {course.isDemoCourse ? (
            <span className="rounded-md bg-[#F59E0B] px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide text-[#0B1220]">
              Demo Class
            </span>
          ) : course.category ? (
            <span className="rounded-md bg-[#0B1220]/85 px-2.5 py-1 text-[11px] font-medium text-white backdrop-blur-xs">
              {course.category}
            </span>
          ) : null}
        </div>
      </Link>

      <div className="flex flex-1 flex-col p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-medium text-[#64748B]">
          <span className="rounded-full bg-[#EFF6FF] px-2.5 py-0.5 text-[#2563EB]">
            {course.level}
          </span>
          {course.priceLabel ? (
            <span className="font-heading text-sm font-bold text-[#0F172A]">
              {course.priceLabel}
            </span>
          ) : null}
        </div>

        <h3 className="mt-3 font-heading text-lg font-bold leading-snug text-[#0F172A] sm:text-[19px]">
          <Link
            href={`/courses/${course.slug}`}
            className="transition-colors hover:text-[#2563EB] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] rounded"
          >
            {course.title}
          </Link>
        </h3>

        <p className="mt-2 flex-1 line-clamp-3 text-sm leading-relaxed text-[#475569]">
          {course.shortDescription}
        </p>

        {(course.durationLabel || course.learningMode) ? (
          <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1.5 border-t border-slate-100 pt-3.5 text-xs text-[#64748B]">
            {course.durationLabel ? (
              <span className="inline-flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5 text-[#2563EB]" aria-hidden="true" />
                {course.durationLabel}
              </span>
            ) : null}
            {course.learningMode ? (
              <span className="inline-flex items-center gap-1.5">
                <MonitorPlay className="h-3.5 w-3.5 text-[#2563EB]" aria-hidden="true" />
                {course.learningMode}
              </span>
            ) : null}
          </div>
        ) : null}

        <div className="mt-4">
          <Link
            href={`/courses/${course.slug}`}
            className="inline-flex w-full min-h-[42px] items-center justify-center gap-2 rounded-[8px] border border-slate-200 bg-white px-4 text-sm font-semibold text-[#0F172A] transition-colors hover:border-[#2563EB] hover:bg-[#EFF6FF] hover:text-[#2563EB] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]"
          >
            View Course Details
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </article>
  );
}
