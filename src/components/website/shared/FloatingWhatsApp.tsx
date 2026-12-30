import { MessageCircle } from 'lucide-react';
import { buildWhatsAppHref } from '@/lib/security';

interface FloatingWhatsAppProps {
  phoneOrUrl?: string | null;
  message?: string;
}

export function FloatingWhatsApp({
  phoneOrUrl,
  message = 'Hello Phone Fix Academy, I would like to know more about your mobile repairing courses.',
}: FloatingWhatsAppProps) {
  const href = buildWhatsAppHref(phoneOrUrl, message);
  if (!href) return null;

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat with Phone Fix Academy on WhatsApp"
      className="fixed bottom-5 right-5 z-30 inline-flex h-13 w-13 items-center justify-center rounded-full bg-[#16A34A] text-white shadow-lg transition-transform duration-200 hover:scale-105 hover:bg-[#15803D] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#16A34A] focus-visible:ring-offset-2 sm:h-14 sm:w-14"
    >
      <MessageCircle className="h-6 w-6 sm:h-7 sm:w-7" aria-hidden="true" />
    </a>
  );
}
