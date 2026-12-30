import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import {
  registerStudentWithMobilePassword,
  StudentApiError,
} from '@/lib/server/studentService';

const registerSchema = z.object({
  fullName: z.string().trim().min(2),
  mobileNumber: z.string().trim().min(6),
  password: z.string().min(6),
  deviceIdentifier: z.string().trim().optional(),
  deviceName: z.string().optional(),
  deviceModel: z.string().optional(),
  deviceOs: z.string().optional(),
  fcmToken: z.string().optional(),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Full name, valid mobile number, password (min 6 chars), and device ID are required.' },
        { status: 400 }
      );
    }
    const result = await registerStudentWithMobilePassword(parsed.data);
    return NextResponse.json(result, { status: 201 });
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
      { error: 'Unable to register student account right now.' },
      { status: 500 }
    );
  }
}
