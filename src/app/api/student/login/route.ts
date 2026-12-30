import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import {
  loginStudentWithMobilePassword,
  StudentApiError,
} from '@/lib/server/studentService';

const loginSchema = z.object({
  mobileNumber: z.string().trim().min(6),
  password: z.string().min(1),
  deviceIdentifier: z.string().trim().min(3),
  deviceName: z.string().optional(),
  deviceModel: z.string().optional(),
  deviceOs: z.string().optional(),
  fcmToken: z.string().optional(),
});

// Lightweight brute-force protection per IP for student login endpoint
const recentLoginHits = new Map<string, number[]>();

export async function POST(req: NextRequest) {
  try {
    const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown';
    const nowMs = Date.now();
    const windowMs = 60 * 1000;
    const hits = (recentLoginHits.get(ip) ?? []).filter((t) => nowMs - t < windowMs);
    if (hits.length >= 15) {
      return NextResponse.json(
        { error: 'Too many login attempts. Please wait a minute and try again.' },
        { status: 429 }
      );
    }
    hits.push(nowMs);
    recentLoginHits.set(ip, hits);
    if (recentLoginHits.size > 500) {
      for (const [key, timestamps] of recentLoginHits.entries()) {
        const active = timestamps.filter((t) => nowMs - t < windowMs);
        if (active.length === 0) {
          recentLoginHits.delete(key);
        } else {
          recentLoginHits.set(key, active);
        }
      }
    }

    const body = await req.json();
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Mobile number, password, and device identifier are required.' },
        { status: 400 }
      );
    }
    const result = await loginStudentWithMobilePassword(parsed.data);
    return NextResponse.json(result);
  } catch (err) {
    if (err instanceof StudentApiError) {
      return NextResponse.json(
        {
          error: err.message,
          reason: err.reason,
          deviceLabel: err.deviceLabel,
        },
        { status: err.status }
      );
    }
    return NextResponse.json(
      { error: 'Unable to sign in right now.' },
      { status: 500 }
    );
  }
}
