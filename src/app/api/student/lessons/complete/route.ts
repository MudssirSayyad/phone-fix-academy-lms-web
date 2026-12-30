import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import {
  completeLessonForStudent,
  StudentApiError,
  verifyStudentToken,
} from '@/lib/server/studentService';

const completeSchema = z.object({
  courseId: z.string().min(1),
  lessonId: z.string().min(1),
});

export async function POST(req: NextRequest) {
  try {
    const uid = await verifyStudentToken(req);
    const body = await req.json();
    const parsed = completeSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'courseId and lessonId are required.' },
        { status: 400 }
      );
    }
    const result = await completeLessonForStudent({
      uid,
      courseId: parsed.data.courseId,
      lessonId: parsed.data.lessonId,
    });
    return NextResponse.json(result);
  } catch (err) {
    if (err instanceof StudentApiError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json(
      { error: 'Unable to update lesson completion.' },
      { status: 500 }
    );
  }
}
