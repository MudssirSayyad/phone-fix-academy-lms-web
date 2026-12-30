import { Suspense } from 'react';
import type { Metadata } from 'next';
import {
  Clock,
  ExternalLink,
  Instagram,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  Youtube,
} from 'lucide-react';
import { ContactEnquiryForm } from '@/components/website/forms/ContactEnquiryForm';
import { PageBanner } from '@/components/website/shared/PageBanner';
import { buildWhatsAppHref, isSafeHttpUrl } from '@/lib/security';
import {
  getServerPublicCourses,
  getServerWebsiteContent,
  getSiteUrl,
} from '@/lib/server/publicData';

export const revalidate = 60;

export async function generateMetadata(): Promise<Metadata> {
  const content = await getServerWebsiteContent();
  const siteUrl = getSiteUrl();
  return {
    title: 'Contact Us',
    description: `Contact ${content.company.name} for mobile repairing course admissions, demo class bookings, and enquiries.`,
    alternates: { canonical: `${siteUrl}/contact` },
  };
}

export default async function ContactPage() {
  const [content, courses] = await Promise.all([
    getServerWebsiteContent(),
    getServerPublicCourses(),
  ]);

  const phone = content.contact.mobileNumber?.trim();
  const email = content.contact.email?.trim();
  const address = content.contact.address?.trim();
  const businessHours = content.contact.businessHours?.trim();
  const mapsUrl = isSafeHttpUrl(content.contact.googleMapsUrl)
    ? content.contact.googleMapsUrl.trim()
    : null;
  const youtubeUrl = isSafeHttpUrl(content.social.youtubeUrl)
    ? content.social.youtubeUrl.trim()
    : null;
  const instagramUrl = isSafeHttpUrl(content.social.instagramUrl)
    ? content.social.instagramUrl.trim()
    : null;
  const whatsappHref = buildWhatsAppHref(
    content.social.whatsappUrl || content.contact.mobileNumber,
    'Hello Phone Fix Academy, I would like to know more about your mobile repairing courses.'
  );

  return (
    <>
      <PageBanner
        eyebrow="Get In Touch"
        title="Contact & Admissions"
        description={`Reach out to ${content.company.name} for course guidance, demo class booking, or general enquiries.`}
        imageUrl="/images/website/training/training-workbench.jpg"
        imageAlt="Phone Fix Academy training bench"
        breadcrumbs={[
          { label: 'Home', href: '/' },
          { label: 'Contact Us' },
        ]}
      />

      <section className="site-section bg-white">
        <div className="site-container grid gap-10 lg:grid-cols-12">
          {/* Left: Academy Contact Details */}
          <div className="min-w-0 space-y-6 lg:col-span-5">
            <div>
              <h2 className="font-heading text-2xl font-bold text-[#0F172A]">
                Contact Information
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-[#475569]">
                Send an enquiry using the form or reach us directly through phone, email, or WhatsApp.
              </p>
            </div>

            <div className="space-y-4">
              {phone ? (
                <a
                  href={`tel:${phone.replace(/[^\d+]/g, '')}`}
                  className="flex items-start gap-3.5 rounded-2xl border border-slate-200 bg-[#F5F7FA] p-4 transition-colors hover:border-blue-200"
                >
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EFF6FF] text-[#2563EB]">
                    <Phone className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <div>
                    <p className="text-xs font-medium text-[#64748B]">Phone</p>
                    <p className="mt-0.5 font-heading text-sm font-semibold text-[#0F172A]">
                      {phone}
                    </p>
                  </div>
                </a>
              ) : null}

              {email ? (
                <a
                  href={`mailto:${email}`}
                  className="flex items-start gap-3.5 rounded-2xl border border-slate-200 bg-[#F5F7FA] p-4 transition-colors hover:border-blue-200"
                >
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EFF6FF] text-[#2563EB]">
                    <Mail className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-[#64748B]">Email</p>
                    <p className="mt-0.5 break-all font-heading text-sm font-semibold text-[#0F172A]">
                      {email}
                    </p>
                  </div>
                </a>
              ) : null}

              {whatsappHref ? (
                <a
                  href={whatsappHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-start gap-3.5 rounded-2xl border border-emerald-200 bg-emerald-50/60 p-4 transition-colors hover:bg-emerald-50"
                >
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#16A34A] text-white">
                    <MessageCircle className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <div>
                    <p className="text-xs font-medium text-emerald-800">
                      WhatsApp
                    </p>
                    <p className="mt-0.5 font-heading text-sm font-semibold text-[#0F172A]">
                      Message us on WhatsApp
                    </p>
                  </div>
                </a>
              ) : null}

              {address ? (
                <div className="flex items-start gap-3.5 rounded-2xl border border-slate-200 bg-[#F5F7FA] p-4">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EFF6FF] text-[#2563EB]">
                    <MapPin className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <div>
                    <p className="text-xs font-medium text-[#64748B]">Address</p>
                    <p className="mt-0.5 text-sm leading-relaxed text-[#0F172A]">
                      {address}
                    </p>
                    {mapsUrl ? (
                      <a
                        href={mapsUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-1.5 inline-flex items-center gap-1 text-xs font-semibold text-[#2563EB] hover:underline"
                      >
                        Open in Google Maps
                        <ExternalLink className="h-3 w-3" aria-hidden="true" />
                      </a>
                    ) : null}
                  </div>
                </div>
              ) : null}

              {businessHours ? (
                <div className="flex items-start gap-3.5 rounded-2xl border border-slate-200 bg-[#F5F7FA] p-4">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EFF6FF] text-[#2563EB]">
                    <Clock className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <div>
                    <p className="text-xs font-medium text-[#64748B]">
                      Business Hours
                    </p>
                    <p className="mt-0.5 text-sm font-medium text-[#0F172A]">
                      {businessHours}
                    </p>
                  </div>
                </div>
              ) : null}
            </div>

            {youtubeUrl || instagramUrl ? (
              <div className="pt-2">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">
                  Follow Us
                </p>
                <div className="mt-3 flex flex-wrap gap-3">
                  {youtubeUrl ? (
                    <a
                      href={youtubeUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-[#0F172A] transition-colors hover:border-red-200 hover:bg-red-50"
                    >
                      <Youtube className="h-4 w-4 text-red-600" aria-hidden="true" />
                      YouTube
                    </a>
                  ) : null}
                  {instagramUrl ? (
                    <a
                      href={instagramUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-[#0F172A] transition-colors hover:border-pink-200 hover:bg-pink-50"
                    >
                      <Instagram className="h-4 w-4 text-pink-600" aria-hidden="true" />
                      Instagram
                    </a>
                  ) : null}
                </div>
              </div>
            ) : null}
          </div>

          {/* Right: Admission Enquiry Form */}
          <div className="min-w-0 lg:col-span-7">
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
              <h2 className="font-heading text-2xl font-bold text-[#0F172A]">
                Send an Admission Enquiry
              </h2>
              <p className="mt-1.5 text-sm text-[#475569]">
                No registration required. Share your details and our team will contact you.
              </p>

              <div className="mt-6">
                <Suspense
                  fallback={
                    <div className="h-64 animate-pulse rounded-xl bg-slate-100" />
                  }
                >
                  <ContactEnquiryForm courses={courses} />
                </Suspense>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
