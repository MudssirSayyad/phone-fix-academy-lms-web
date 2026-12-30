import Link from 'next/link';
import {
  ExternalLink,
  Instagram,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  Youtube,
} from 'lucide-react';
import {
  buildWhatsAppHref,
  isPublishedPlayStoreUrl,
  isSafeAssetUrl,
  isSafeHttpUrl,
} from '@/lib/security';
import type { PublicCourseSummary, WebsiteContent } from '@/types';

interface FooterProps {
  content: WebsiteContent;
  courses?: PublicCourseSummary[];
}

export function WebsiteFooter({ content, courses = [] }: FooterProps) {
  const year = new Date().getFullYear();
  const logoSrc = isSafeAssetUrl(content.company.logoUrl)
    ? content.company.logoUrl.trim()
    : '';
  const featuredLinks = courses.filter((c) => !c.isDemoCourse).slice(0, 3);
  const demoCourse = courses.find((c) => c.isDemoCourse);
  const validPlayStore = isPublishedPlayStoreUrl(content.home.playStoreUrl)
    ? content.home.playStoreUrl.trim()
    : null;
  const youtubeUrl = isSafeHttpUrl(content.social.youtubeUrl)
    ? content.social.youtubeUrl.trim()
    : null;
  const instagramUrl = isSafeHttpUrl(content.social.instagramUrl)
    ? content.social.instagramUrl.trim()
    : null;
  const mapsUrl = isSafeHttpUrl(content.contact.googleMapsUrl)
    ? content.contact.googleMapsUrl.trim()
    : null;
  const whatsappHref = buildWhatsAppHref(
    content.social.whatsappUrl || content.contact.mobileNumber,
    'Hello Phone Fix Academy, I would like to know more about your mobile repairing courses.'
  );

  return (
    <footer className="mt-auto bg-[#0B1220] text-slate-300 border-t border-slate-800">
      <div className="site-container py-12 lg:py-16">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
          {/* Column 1: Academy Identity */}
          <div className="space-y-4">
            <Link href="/" className="inline-flex items-center gap-3">
              {logoSrc ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={logoSrc}
                  alt={`${content.company.name} logo`}
                  width={40}
                  height={40}
                  className="h-10 w-10 rounded-lg bg-white p-0.5 object-cover"
                />
              ) : null}
              <div className="leading-tight">
                <span className="block font-heading text-base font-bold text-white">
                  {content.company.name}
                </span>
                <span className="block text-xs text-slate-400">
                  {content.company.tagline}
                </span>
              </div>
            </Link>
            <p className="text-sm leading-relaxed text-slate-400">
              {content.footer.description}
            </p>
          </div>

          {/* Column 2: Quick Links (No public Admin Login link) */}
          <div>
            <h3 className="mb-4 font-heading text-sm font-semibold uppercase tracking-wider text-white">
              Quick Links
            </h3>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link href="/" className="transition-colors hover:text-white">
                  Home
                </Link>
              </li>
              <li>
                <Link href="/about" className="transition-colors hover:text-white">
                  About Us
                </Link>
              </li>
              <li>
                <Link href="/courses" className="transition-colors hover:text-white">
                  Courses
                </Link>
              </li>
              <li>
                <Link href="/contact" className="transition-colors hover:text-white">
                  Contact Us
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 3: Courses & App */}
          <div>
            <h3 className="mb-4 font-heading text-sm font-semibold uppercase tracking-wider text-white">
              Courses &amp; App
            </h3>
            <ul className="space-y-2.5 text-sm">
              {featuredLinks.map((course) => (
                <li key={course.id}>
                  <Link
                    href={`/courses/${course.slug}`}
                    className="line-clamp-1 transition-colors hover:text-white"
                  >
                    {course.title}
                  </Link>
                </li>
              ))}
              {demoCourse ? (
                <li>
                  <Link
                    href={`/courses/${demoCourse.slug}`}
                    className="text-[#F59E0B] transition-colors hover:text-amber-300"
                  >
                    Demo Class
                    {demoCourse.priceLabel ? ` (${demoCourse.priceLabel})` : ''}
                  </Link>
                </li>
              ) : null}
              {validPlayStore ? (
                <li>
                  <a
                    href={validPlayStore}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 transition-colors hover:text-white"
                  >
                    Student Android App
                    <ExternalLink className="h-3 w-3" aria-hidden="true" />
                  </a>
                </li>
              ) : null}
            </ul>
          </div>

          {/* Column 4: Contact & Social */}
          <div>
            <h3 className="mb-4 font-heading text-sm font-semibold uppercase tracking-wider text-white">
              Contact Us
            </h3>
            <ul className="space-y-3 text-sm text-slate-400">
              {content.contact.mobileNumber ? (
                <li className="flex items-start gap-2.5">
                  <Phone
                    className="mt-0.5 h-4 w-4 shrink-0 text-[#F59E0B]"
                    aria-hidden="true"
                  />
                  <a
                    href={`tel:${content.contact.mobileNumber.replace(/[^\d+]/g, '')}`}
                    className="transition-colors hover:text-white"
                  >
                    {content.contact.mobileNumber}
                  </a>
                </li>
              ) : null}
              {content.contact.email ? (
                <li className="flex items-start gap-2.5">
                  <Mail
                    className="mt-0.5 h-4 w-4 shrink-0 text-[#F59E0B]"
                    aria-hidden="true"
                  />
                  <a
                    href={`mailto:${content.contact.email}`}
                    className="break-all transition-colors hover:text-white"
                  >
                    {content.contact.email}
                  </a>
                </li>
              ) : null}
              {content.contact.address ? (
                <li className="flex items-start gap-2.5">
                  <MapPin
                    className="mt-0.5 h-4 w-4 shrink-0 text-[#F59E0B]"
                    aria-hidden="true"
                  />
                  <div>
                    <p>{content.contact.address}</p>
                    {mapsUrl ? (
                      <a
                        href={mapsUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-blue-400 hover:text-blue-300"
                      >
                        Google Maps
                        <ExternalLink className="h-3 w-3" aria-hidden="true" />
                      </a>
                    ) : null}
                  </div>
                </li>
              ) : null}
            </ul>

            <div className="mt-5 flex flex-wrap gap-2.5">
              {youtubeUrl ? (
                <a
                  href={youtubeUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="YouTube"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-700 bg-slate-900 text-slate-300 transition-colors hover:border-slate-500 hover:text-white"
                >
                  <Youtube className="h-4 w-4" aria-hidden="true" />
                </a>
              ) : null}
              {instagramUrl ? (
                <a
                  href={instagramUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Instagram"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-700 bg-slate-900 text-slate-300 transition-colors hover:border-slate-500 hover:text-white"
                >
                  <Instagram className="h-4 w-4" aria-hidden="true" />
                </a>
              ) : null}
              {whatsappHref ? (
                <a
                  href={whatsappHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="WhatsApp"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-emerald-700/60 bg-emerald-950/60 text-emerald-400 transition-colors hover:bg-[#16A34A] hover:text-white"
                >
                  <MessageCircle className="h-4 w-4" aria-hidden="true" />
                </a>
              ) : null}
            </div>
          </div>
        </div>

        {/* Bottom Legal Bar */}
        <div className="mt-10 flex flex-col items-center justify-between gap-4 border-t border-slate-800 pt-6 text-xs text-slate-400 sm:flex-row">
          <p>
            &copy; {year} {content.company.name}. All rights reserved.
          </p>
          <div className="flex items-center gap-6">
            <Link
              href="/privacy-policy"
              className="transition-colors hover:text-white"
            >
              Privacy Policy
            </Link>
            <Link href="/terms" className="transition-colors hover:text-white">
              Terms &amp; Conditions
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
