import { Instagram, Mail, MessageCircle, Phone, Youtube } from 'lucide-react';
import { buildWhatsAppHref, isSafeHttpUrl } from '@/lib/security';
import type { WebsiteContent } from '@/types';

export function TopContactBar({ content }: { content: WebsiteContent }) {
  const phone = content.contact.mobileNumber?.trim();
  const email = content.contact.email?.trim();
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

  if (!phone && !email && !youtubeUrl && !instagramUrl && !whatsappHref) {
    return null;
  }

  return (
    <div className="hidden bg-[#0B1220] text-slate-300 sm:block">
      <div className="site-container flex h-9 items-center justify-between text-xs">
        <div className="flex items-center gap-5">
          {phone ? (
            <a
              href={`tel:${phone.replace(/[^\d+]/g, '')}`}
              className="inline-flex items-center gap-1.5 transition-colors hover:text-white"
            >
              <Phone className="h-3.5 w-3.5 text-[#F59E0B]" aria-hidden="true" />
              <span>{phone}</span>
            </a>
          ) : null}
          {email ? (
            <a
              href={`mailto:${email}`}
              className="inline-flex items-center gap-1.5 transition-colors hover:text-white"
            >
              <Mail className="h-3.5 w-3.5 text-[#F59E0B]" aria-hidden="true" />
              <span>{email}</span>
            </a>
          ) : null}
        </div>

        <div className="flex items-center gap-3.5">
          {youtubeUrl ? (
            <a
              href={youtubeUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Phone Fix Academy on YouTube"
              className="transition-colors hover:text-white"
            >
              <Youtube className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
          ) : null}
          {instagramUrl ? (
            <a
              href={instagramUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Phone Fix Academy on Instagram"
              className="transition-colors hover:text-white"
            >
              <Instagram className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
          ) : null}
          {whatsappHref ? (
            <a
              href={whatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Contact Phone Fix Academy on WhatsApp"
              className="inline-flex items-center gap-1 text-emerald-400 transition-colors hover:text-emerald-300"
            >
              <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="font-medium">WhatsApp</span>
            </a>
          ) : null}
        </div>
      </div>
    </div>
  );
}
