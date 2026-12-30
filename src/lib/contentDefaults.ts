import type { WebsiteContent } from '@/types';
import { mockWebsiteContent } from '@/mock/mockCompany';
import { getSafeYouTubeId } from '@/lib/security';

/**
 * Safely merges persisted Firestore WebsiteContent documents with newly added
 * optional fields so existing saved content is never overwritten or lost.
 */
export function mergeWebsiteContent(
  raw?: Partial<WebsiteContent> | null
): WebsiteContent {
  if (!raw) {
    return structuredClone(mockWebsiteContent);
  }

  const base = mockWebsiteContent;
  const rawPromoUrl = raw.home?.promoVideoUrl ?? base.home.promoVideoUrl;
  const cleanedPromoUrl = getSafeYouTubeId(rawPromoUrl) ? rawPromoUrl : '';

  return {
    company: {
      ...base.company,
      ...(raw.company ?? {}),
      highlights: raw.company?.highlights ?? base.company.highlights,
      promotionalImages:
        raw.company?.promotionalImages ?? base.company.promotionalImages,
    },
    home: {
      ...base.home,
      ...(raw.home ?? {}),
      heroLabel: raw.home?.heroLabel ?? base.home.heroLabel,
      heroHighlights: raw.home?.heroHighlights ?? base.home.heroHighlights,
      promoVideoUrl: cleanedPromoUrl,
      promoVideoHeading:
        raw.home?.promoVideoHeading ?? base.home.promoVideoHeading,
      promoVideoDescription:
        raw.home?.promoVideoDescription ?? base.home.promoVideoDescription,
      promoVideoEnabled:
        raw.home?.promoVideoEnabled ?? Boolean(cleanedPromoUrl),
      learningAreas: raw.home?.learningAreas ?? base.home.learningAreas,
      whyChooseUs: raw.home?.whyChooseUs ?? base.home.whyChooseUs,
      features: raw.home?.features ?? base.home.features,
      studentAppEnabled:
        raw.home?.studentAppEnabled ?? base.home.studentAppEnabled ?? true,
      studentAppHighlights:
        raw.home?.studentAppHighlights ?? base.home.studentAppHighlights,
      studentAppScreenshots:
        raw.home?.studentAppScreenshots ?? base.home.studentAppScreenshots,
    },
    about: {
      ...base.about,
      ...(raw.about ?? {}),
      heading: raw.about?.heading ?? base.about.heading,
      aboutImageUrl: raw.about?.aboutImageUrl ?? base.about.aboutImageUrl,
      highlights: raw.about?.highlights ?? base.about.highlights,
      whatWeOffer: raw.about?.whatWeOffer ?? base.about.whatWeOffer,
      whyStudentsChooseUs:
        raw.about?.whyStudentsChooseUs ?? base.about.whyStudentsChooseUs,
      images: raw.about?.images ?? base.about.images,
    },
    gallery: raw.gallery ?? base.gallery ?? [],
    faqs: raw.faqs ?? base.faqs ?? [],
    contact: {
      ...base.contact,
      ...(raw.contact ?? {}),
      businessHours: raw.contact?.businessHours ?? base.contact.businessHours,
    },
    social: {
      ...base.social,
      ...(raw.social ?? {}),
    },
    footer: {
      ...base.footer,
      ...(raw.footer ?? {}),
    },
    legal: {
      privacyPolicyContent:
        raw.legal?.privacyPolicyContent ??
        base.legal?.privacyPolicyContent ??
        '',
      termsContent: raw.legal?.termsContent ?? base.legal?.termsContent ?? '',
    },
    updatedAt: raw.updatedAt ?? base.updatedAt,
  };
}
