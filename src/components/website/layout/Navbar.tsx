'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { GraduationCap, Menu, MessageCircle, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { buildWhatsAppHref, isSafeAssetUrl } from '@/lib/security';
import { cn } from '@/lib/utils';
import type { PublicCourseSummary, WebsiteContent } from '@/types';

const NAV_LINKS = [
  { href: '/', label: 'Home' },
  { href: '/about', label: 'About Us' },
  { href: '/courses', label: 'Courses' },
  { href: '/contact', label: 'Contact Us' },
];

interface NavbarProps {
  content: WebsiteContent;
  demoCourse?: PublicCourseSummary | null;
}

export function WebsiteNavbar({ content, demoCourse }: NavbarProps) {
  const pathname = usePathname();
  const [openPath, setOpenPath] = useState<string | null>(null);
  const mobileOpen = openPath === pathname;
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);
  const menuButtonRef = useRef<HTMLButtonElement | null>(null);

  const logoSrc = isSafeAssetUrl(content.company.logoUrl)
    ? content.company.logoUrl.trim()
    : '';
  const demoHref = demoCourse
    ? `/courses/${demoCourse.slug}`
    : '/contact?subject=Demo+Class+Booking';
  const demoLabel = demoCourse?.priceLabel
    ? `Book Demo • ${demoCourse.priceLabel}`
    : 'Book Demo Class';
  const whatsappHref = buildWhatsAppHref(
    content.social.whatsappUrl || content.contact.mobileNumber,
    demoCourse
      ? 'Hello Phone Fix Academy, I would like to book a demo class. Please share the details.'
      : 'Hello Phone Fix Academy, I would like to know more about your mobile repairing courses.'
  );

  // Prevent background scrolling & support Escape key when mobile drawer is open
  useEffect(() => {
    if (!mobileOpen) return;
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeButtonRef.current?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpenPath(null);
        menuButtonRef.current?.focus();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = originalOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [mobileOpen]);

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur-md">
      <div className="site-container flex h-16 items-center justify-between gap-4">
        <Link
          href="/"
          className="flex min-w-0 items-center gap-2.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] focus-visible:ring-offset-2 rounded-lg"
        >
          {logoSrc ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={logoSrc}
              alt={`${content.company.name} logo`}
              width={40}
              height={40}
              className="h-9 w-9 shrink-0 rounded-full object-cover border border-slate-200"
            />
          ) : (
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#2563EB] text-white">
              <GraduationCap className="h-5 w-5" aria-hidden="true" />
            </div>
          )}
          <div className="min-w-0 leading-tight">
            <span className="block truncate font-heading text-base font-bold tracking-tight text-[#0F172A]">
              {content.company.name}
            </span>
            <span className="hidden truncate text-[11px] font-medium text-[#64748B] xl:block">
              {content.company.tagline}
            </span>
          </div>
        </Link>

        {/* Desktop Navigation */}
        <nav
          className="hidden items-center gap-1 md:flex"
          aria-label="Primary navigation"
        >
          {NAV_LINKS.map((link) => {
            const active =
              link.href === '/'
                ? pathname === '/'
                : pathname.startsWith(link.href);
            return (
              <Link
                key={link.href}
                href={link.href}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'rounded-lg px-3.5 py-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]',
                  active
                    ? 'bg-[#EFF6FF] text-[#2563EB]'
                    : 'text-[#475569] hover:bg-slate-100 hover:text-[#0F172A]'
                )}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        {/* Desktop Actions (No public Admin login button) */}
        <div className="hidden items-center gap-2.5 md:flex">
          {whatsappHref ? (
            <Button
              size="sm"
              variant="outline"
              className="border-emerald-200 text-[#16A34A] hover:bg-emerald-50 hover:text-[#15803D] rounded-[8px]"
              asChild
            >
              <a href={whatsappHref} target="_blank" rel="noopener noreferrer">
                <MessageCircle className="h-4 w-4" aria-hidden="true" />
                WhatsApp
              </a>
            </Button>
          ) : null}
          <Button
            size="sm"
            className="rounded-[8px] bg-[#2563EB] text-white hover:bg-[#1D4ED8]"
            asChild
          >
            <Link href={demoHref}>{demoLabel}</Link>
          </Button>
        </div>

        {/* Mobile Menu Toggle */}
        <button
          ref={menuButtonRef}
          type="button"
          className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 text-[#0F172A] hover:bg-slate-100 md:hidden focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]"
          onClick={() => setOpenPath(pathname)}
          aria-expanded={mobileOpen}
          aria-controls="mobile-nav-drawer"
          aria-label="Open navigation menu"
        >
          <Menu className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>
      </header>

      {/* Accessible Mobile Drawer (rendered outside <header> so backdrop-blur doesn't trap position: fixed) */}
      {mobileOpen ? (
        <div
          className="fixed inset-0 z-50 md:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Mobile navigation"
          id="mobile-nav-drawer"
        >
          <div
            className="fixed inset-0 bg-[#0B1220]/60 backdrop-blur-xs"
            onClick={() => setOpenPath(null)}
            aria-hidden="true"
          />
          <div className="fixed inset-y-0 right-0 flex w-full max-w-xs flex-col bg-white shadow-xl">
            <div className="flex h-16 items-center justify-between border-b border-slate-200 px-5">
              <span className="font-heading text-base font-bold text-[#0F172A]">
                {content.company.name}
              </span>
              <button
                ref={closeButtonRef}
                type="button"
                className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-[#475569] hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]"
                onClick={() => setOpenPath(null)}
                aria-label="Close navigation menu"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <nav className="flex-1 overflow-y-auto px-4 py-4 space-y-1">
              {NAV_LINKS.map((link) => {
                const active =
                  link.href === '/'
                    ? pathname === '/'
                    : pathname.startsWith(link.href);
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    aria-current={active ? 'page' : undefined}
                    onClick={() => setOpenPath(null)}
                    className={cn(
                      'flex min-h-[44px] items-center rounded-lg px-3.5 text-sm font-medium transition-colors',
                      active
                        ? 'bg-[#EFF6FF] text-[#2563EB]'
                        : 'text-[#0F172A] hover:bg-slate-100'
                    )}
                  >
                    {link.label}
                  </Link>
                );
              })}
            </nav>

            <div className="border-t border-slate-200 p-4 space-y-2.5">
              <Button
                className="w-full min-h-[44px] rounded-[8px] bg-[#2563EB] text-white hover:bg-[#1D4ED8]"
                asChild
              >
                <Link href={demoHref} onClick={() => setOpenPath(null)}>
                  {demoLabel}
                </Link>
              </Button>
              {whatsappHref ? (
                <Button
                  className="w-full min-h-[44px] rounded-[8px] bg-[#16A34A] text-white hover:bg-[#15803D]"
                  asChild
                >
                  <a
                    href={whatsappHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => setOpenPath(null)}
                  >
                    <MessageCircle className="h-4 w-4" aria-hidden="true" />
                    Chat on WhatsApp
                  </a>
                </Button>
              ) : null}
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
