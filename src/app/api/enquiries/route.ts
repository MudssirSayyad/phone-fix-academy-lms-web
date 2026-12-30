import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { normalizeMobileNumber } from '@/lib/utils';
import { getAdminDb } from '@/services/firebase/admin';
import { FIRESTORE_COLLECTIONS } from '@/services/firebase/config';

const enquirySchema = z.object({
  fullName: z.string().trim().min(2, 'Full name is required').max(120),
  mobileNumber: z
    .string()
    .trim()
    .regex(/^[+\d\s()-]{8,20}$/, 'Valid mobile number is required'),
  email: z
    .string()
    .trim()
    .email('Invalid email address')
    .max(160)
    .optional()
    .or(z.literal('')),
  interestedCourse: z.string().trim().max(180).optional().or(z.literal('')),
  subject: z.string().trim().min(3, 'Subject is required').max(180).optional(),
  message: z.string().trim().min(10, 'Message must be at least 10 characters').max(2000),
  // Honeypot anti-spam field — bots fill this in; real users never see it.
  website: z.string().max(200).optional(),
});

// Basic in-memory rate-limiter per IP for abuse protection
const recentIpHits = new Map<string, number[]>();

export async function POST(req: NextRequest) {
  try {
    const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown';
    const nowMs = Date.now();
    const windowMs = 60 * 1000;
    const hits = (recentIpHits.get(ip) ?? []).filter((t) => nowMs - t < windowMs);
    if (hits.length >= 5) {
      return NextResponse.json(
        { error: 'Too many submissions. Please wait a minute before trying again.' },
        { status: 429 }
      );
    }
    hits.push(nowMs);
    recentIpHits.set(ip, hits);
    if (recentIpHits.size > 500) {
      for (const [key, timestamps] of recentIpHits.entries()) {
        const active = timestamps.filter((t) => nowMs - t < windowMs);
        if (active.length === 0) {
          recentIpHits.delete(key);
        } else {
          recentIpHits.set(key, active);
        }
      }
    }

    const body = await req.json();
    const parsed = enquirySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Invalid form input.' },
        { status: 400 }
      );
    }

    // Silently accept honeypot-triggered bot submissions without saving to DB
    if (parsed.data.website && parsed.data.website.trim().length > 0) {
      return NextResponse.json({ ok: true }, { status: 201 });
    }

    const resolvedSubject =
      parsed.data.subject?.trim() ||
      (parsed.data.interestedCourse?.trim()
        ? `Enquiry: ${parsed.data.interestedCourse.trim()}`
        : 'Admission Enquiry');

    const db = getAdminDb();
    if (!db) {
      return NextResponse.json(
        { error: 'Unable to submit enquiry right now. Please contact us via WhatsApp or phone.' },
        { status: 503 }
      );
    }

    const normalizedMobile = normalizeMobileNumber(parsed.data.mobileNumber);
    const fiveMinutesAgoIso = new Date(nowMs - 5 * 60 * 1000).toISOString();

    const dupSnap = await db
      .collection(FIRESTORE_COLLECTIONS.CONTACT_ENQUIRIES)
      .where('normalizedMobile', '==', normalizedMobile)
      .where('submittedAt', '>=', fiveMinutesAgoIso)
      .get();

    const hasSameSubject = dupSnap.docs.some(
      (d) =>
        String(d.data().subject || '').trim().toLowerCase() ===
        resolvedSubject.toLowerCase()
    );

    if (hasSameSubject) {
      return NextResponse.json(
        {
          error:
            'A similar enquiry was already submitted recently. Our team will reach out shortly.',
        },
        { status: 409 }
      );
    }

    const nowIso = new Date().toISOString();
    const record = {
      fullName: parsed.data.fullName,
      mobileNumber: parsed.data.mobileNumber,
      normalizedMobile,
      email: parsed.data.email || null,
      interestedCourse: parsed.data.interestedCourse?.trim() || null,
      subject: resolvedSubject,
      message: parsed.data.message,
      status: 'New' as const,
      submittedAt: nowIso,
      updatedAt: nowIso,
    };

    const docRef = await db
      .collection(FIRESTORE_COLLECTIONS.CONTACT_ENQUIRIES)
      .add(record);

    return NextResponse.json(
      {
        id: docRef.id,
        fullName: record.fullName,
        mobileNumber: record.mobileNumber,
        email: record.email ?? undefined,
        interestedCourse: record.interestedCourse ?? undefined,
        subject: record.subject,
        message: record.message,
        status: record.status,
        submittedAt: record.submittedAt,
        updatedAt: record.updatedAt,
      },
      { status: 201 }
    );
  } catch {
    return NextResponse.json(
      { error: 'Unable to submit enquiry right now. Please try again.' },
      { status: 500 }
    );
  }
}
