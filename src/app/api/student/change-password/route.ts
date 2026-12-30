import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import {
  changeStudentPassword,
  StudentApiError,
  verifyStudentToken,
} from '@/lib/server/studentService';

const changePasswordSchema = z.object({
  newPassword: z
    .string()
    .min(6, 'Password must be at least 6 characters.')
    .max(128, 'Password is too long.'),
});

export async function POST(req: NextRequest) {
  try {
    const uid = await verifyStudentToken(req);
    const body = await req.json();
    const parsed = changePasswordSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Invalid password.' },
        { status: 400 }
      );
    }

    const result = await changeStudentPassword({
      uid,
      newPassword: parsed.data.newPassword,
    });
    return NextResponse.json(result);
  } catch (err) {
    if (err instanceof StudentApiError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json(
      { error: 'Unable to update password right now.' },
      { status: 500 }
    );
  }
}
