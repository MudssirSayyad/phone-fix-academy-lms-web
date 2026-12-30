import type { Metadata } from 'next';
import { PageBanner } from '@/components/website/shared/PageBanner';
import { getServerWebsiteContent, getSiteUrl } from '@/lib/server/publicData';

export const revalidate = 60;

export async function generateMetadata(): Promise<Metadata> {
  const siteUrl = getSiteUrl();
  return {
    title: 'Terms & Conditions',
    description:
      'Terms and Conditions for using the Phone Fix Academy website and student learning services.',
    alternates: { canonical: `${siteUrl}/terms` },
  };
}

export default async function TermsPage() {
  const content = await getServerWebsiteContent();
  const body = content.legal?.termsContent?.trim() || '';
  const paragraphs = body.split(/\n{2,}/).map((p) => p.trim()).filter(Boolean);

  return (
    <>
      <PageBanner
        eyebrow="Legal"
        title="Terms & Conditions"
        description={`Guidelines for using the ${content.company.name} website and student services.`}
        breadcrumbs={[
          { label: 'Home', href: '/' },
          { label: 'Terms & Conditions' },
        ]}
      />

      <section className="site-section bg-white">
        <div className="site-container max-w-3xl space-y-5 text-[15px] leading-relaxed text-[#475569]">
          {paragraphs.map((para, idx) => (
            <p key={idx} className="whitespace-pre-line">
              {para}
            </p>
          ))}
        </div>
      </section>
    </>
  );
}
