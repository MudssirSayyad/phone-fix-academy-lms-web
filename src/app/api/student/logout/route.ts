import { NextRequest, NextResponse } from 'next/server';
import {
  logoutStudentDevice,
  StudentApiError,
  verifyStudentToken,
} from '@/lib/server/studentService';

export async function POST(req: NextRequest) {
  try {
    const uid = await verifyStudentToken(req);
    const result = await logoutStudentDevice(uid);
    return NextResponse.json(result);
  } catch (err) {
    if (err instanceof StudentApiError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json(
      { error: 'Unable to complete logout.' },
      { status: 500 }
    );
  }
}
