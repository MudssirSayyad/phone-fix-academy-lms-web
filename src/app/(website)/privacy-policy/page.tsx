import type { Metadata } from 'next';
import { PageBanner } from '@/components/website/shared/PageBanner';
import { getServerWebsiteContent, getSiteUrl } from '@/lib/server/publicData';

export const revalidate = 60;

export async function generateMetadata(): Promise<Metadata> {
  const siteUrl = getSiteUrl();
  return {
    title: 'Privacy Policy',
    description:
      'Privacy Policy explaining how Phone Fix Academy handles enquiry and student application information.',
    alternates: { canonical: `${siteUrl}/privacy-policy` },
  };
}

export default async function PrivacyPolicyPage() {
  const content = await getServerWebsiteContent();
  const body = content.legal?.privacyPolicyContent?.trim() || '';
  const paragraphs = body.split(/\n{2,}/).map((p) => p.trim()).filter(Boolean);

  return (
    <>
      <PageBanner
        eyebrow="Legal"
        title="Privacy Policy"
        description={`How ${content.company.name} collects, uses, and protects your information.`}
        breadcrumbs={[
          { label: 'Home', href: '/' },
          { label: 'Privacy Policy' },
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
