import Link from 'next/link';
import { ArrowLeft, Compass } from 'lucide-react';
import { Button } from '@/components/ui/button';

export default function NotFound() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-[#F5F7FA] px-4 py-16">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#EFF6FF] text-[#2563EB]">
          <Compass className="h-7 w-7" aria-hidden="true" />
        </div>
        <p className="mt-4 text-xs font-bold uppercase tracking-wider text-[#2563EB]">
          Error 404
        </p>
        <h1 className="mt-1 font-heading text-2xl font-bold text-[#0F172A]">
          Page Not Found
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-[#475569]">
          The page you are looking for may have been moved, removed, or does not exist.
        </p>
        <div className="mt-6 flex flex-col gap-2.5 sm:flex-row sm:justify-center">
          <Button className="bg-[#2563EB] text-white hover:bg-[#1D4ED8]" asChild>
            <Link href="/">
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Back to Home
            </Link>
          </Button>
          <Button variant="outline" asChild>
            <Link href="/courses">Explore Courses</Link>
          </Button>
        </div>
      </div>
    </main>
  );
}
