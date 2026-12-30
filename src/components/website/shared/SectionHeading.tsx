import { cn } from '@/lib/utils';

interface SectionHeadingProps {
  eyebrow?: string;
  title: string;
  description?: string;
  align?: 'left' | 'center';
  dark?: boolean;
  className?: string;
}

export function SectionHeading({
  eyebrow,
  title,
  description,
  align = 'left',
  dark = false,
  className,
}: SectionHeadingProps) {
  return (
    <div
      className={cn(
        align === 'center' ? 'mx-auto max-w-2xl text-center' : 'max-w-2xl',
        className
      )}
    >
      {eyebrow ? (
        <p
          className={cn(
            'text-xs font-semibold uppercase tracking-[0.14em]',
            dark ? 'text-[#F59E0B]' : 'text-[#2563EB]'
          )}
        >
          {eyebrow}
        </p>
      ) : null}
      <h2
        className={cn(
          'mt-2 font-heading text-[clamp(1.75rem,3vw,2.5rem)] font-bold leading-[1.15] tracking-tight',
          dark ? 'text-white' : 'text-[#0F172A]'
        )}
      >
        {title}
      </h2>
      {description ? (
        <p
          className={cn(
            'mt-3 text-[15px] leading-relaxed sm:text-base',
            dark ? 'text-slate-300' : 'text-[#475569]'
          )}
        >
          {description}
        </p>
      ) : null}
    </div>
  );
}
