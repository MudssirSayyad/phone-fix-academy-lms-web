import type { Metadata } from 'next';
import { getServerWebsiteContent } from '@/lib/server/publicData';

export const revalidate = 60;

export const metadata: Metadata = {
  title: 'Terms & Conditions',
  robots: { index: false, follow: false },
};

export default async function EmbeddedTermsPage() {
  const content = await getServerWebsiteContent();
  const body = content.legal?.termsContent?.trim() || '';
  const paragraphs = body
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);

  return (
    <main className="min-h-screen bg-white px-5 py-6 text-[#0F172A]">
      <div className="mx-auto max-w-2xl space-y-4">
        <div className="border-b border-slate-200 pb-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#2563EB]">
            {content.company.name}
          </p>
          <h1 className="mt-1 font-heading text-2xl font-bold text-[#0F172A]">
            Terms &amp; Conditions
          </h1>
        </div>
        <div className="space-y-4 text-[14.5px] leading-relaxed text-[#475569]">
          {paragraphs.length > 0 ? (
            paragraphs.map((para, idx) => (
              <p key={idx} className="whitespace-pre-line">
                {para}
              </p>
            ))
          ) : (
            <p>Terms and conditions details will be updated soon.</p>
          )}
        </div>
      </div>
    </main>
  );
}
