import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import { SafeImage } from '@/components/website/shared/SafeImage';

interface BreadcrumbItem {
  label: string;
  href?: string;
}

interface PageBannerProps {
  eyebrow?: string;
  title: string;
  description?: string;
  imageUrl?: string;
  imageAlt?: string;
  breadcrumbs?: BreadcrumbItem[];
  children?: React.ReactNode;
}

export function PageBanner({
  eyebrow,
  title,
  description,
  imageUrl,
  imageAlt = '',
  breadcrumbs,
  children,
}: PageBannerProps) {
  return (
    <section className="relative overflow-hidden bg-[#0B1220] text-white">
      {imageUrl ? (
        <div className="pointer-events-none absolute inset-0" aria-hidden="true">
          <SafeImage
            src={imageUrl}
            alt={imageAlt}
            fill
            priority
            className="object-cover opacity-25"
            sizes="100vw"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#0B1220] via-[#0B1220]/90 to-[#172554]/80" />
        </div>
      ) : null}

      <div className="site-container relative z-10 py-12 sm:py-16 lg:py-20">
        {breadcrumbs && breadcrumbs.length > 0 ? (
          <nav
            aria-label="Breadcrumb"
            className="mb-4 flex flex-wrap items-center gap-1.5 text-xs text-slate-300"
          >
            {breadcrumbs.map((crumb, idx) => (
              <span key={`${crumb.label}-${idx}`} className="inline-flex items-center gap-1.5">
                {idx > 0 ? (
                  <ChevronRight className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
                ) : null}
                {crumb.href ? (
                  <Link
                    href={crumb.href}
                    className="transition-colors hover:text-white"
                  >
                    {crumb.label}
                  </Link>
                ) : (
                  <span className="text-slate-100">{crumb.label}</span>
                )}
              </span>
            ))}
          </nav>
        ) : null}

        {eyebrow ? (
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#F59E0B]">
            {eyebrow}
          </p>
        ) : null}
        <h1 className="mt-2 max-w-3xl font-heading text-[clamp(2rem,4vw,3rem)] font-bold leading-[1.12] tracking-tight text-white">
          {title}
        </h1>
        {description ? (
          <p className="mt-3 max-w-2xl text-[15px] leading-relaxed text-slate-200 sm:text-base">
            {description}
          </p>
        ) : null}
        {children ? <div className="mt-6">{children}</div> : null}
      </div>
    </section>
  );
}
