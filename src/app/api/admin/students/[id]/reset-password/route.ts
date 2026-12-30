import { NextRequest, NextResponse } from 'next/server';
import { verifyAdminRequest } from '@/lib/server/adminAuth';
import {
  resetStudentPasswordByAdmin,
  StudentApiError,
} from '@/lib/server/studentService';

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await verifyAdminRequest(req);
    const { id } = await context.params;
    const result = await resetStudentPasswordByAdmin(id);
    return NextResponse.json(result);
  } catch (err) {
    if (err instanceof StudentApiError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    const message = err instanceof Error ? err.message : 'Unable to reset password.';
    const status = message.startsWith('Unauthorized')
      ? 401
      : message.startsWith('Forbidden')
        ? 403
        : 500;
    return NextResponse.json({ error: message }, { status });
  }
}
