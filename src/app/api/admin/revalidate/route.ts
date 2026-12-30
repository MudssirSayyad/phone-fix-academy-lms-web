import { NextRequest, NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { verifyAdminRequest } from '@/lib/server/adminAuth';

export async function POST(req: NextRequest) {
  try {
    await verifyAdminRequest(req);
    const body = (await req.json().catch(() => ({}))) as { paths?: string[] };
    const requested = Array.isArray(body.paths) ? body.paths : [];

    const allowedStatic = new Set([
      '/',
      '/about',
      '/courses',
      '/contact',
      '/privacy-policy',
      '/terms',
      '/legal/privacy-policy',
      '/legal/terms',
      '/sitemap.xml',
    ]);

    const revalidated: string[] = [];
    if (requested.length === 0) {
      for (const path of allowedStatic) {
        revalidatePath(path);
        revalidated.push(path);
      }
      revalidatePath('/courses/[slug]', 'page');
      revalidated.push('/courses/[slug]');
    } else {
      for (const p of requested) {
        if (typeof p !== 'string') continue;
        if (allowedStatic.has(p)) {
          revalidatePath(p);
          revalidated.push(p);
        } else if (p.startsWith('/courses/')) {
          revalidatePath(p);
          revalidated.push(p);
        }
      }
    }

    return NextResponse.json({ ok: true, revalidated });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Revalidation failed.';
    const status = message.startsWith('Unauthorized')
      ? 401
      : message.startsWith('Forbidden')
        ? 403
        : 500;
    return NextResponse.json({ error: message }, { status });
  }
}
