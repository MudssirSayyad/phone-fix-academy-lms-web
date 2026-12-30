'use client';

import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Bell, Send } from 'lucide-react';
import { toast } from 'sonner';
import { EmptyState } from '@/components/common/EmptyState';
import { TableSkeleton } from '@/components/common/LoadingSkeleton';
import { StatusBadge } from '@/components/common/StatusBadge';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Textarea } from '@/components/ui/textarea';
import { useAdminAuth } from '@/features/auth/AuthContext';
import { formatDateTime } from '@/lib/utils';
import { repositories } from '@/services/repositories';
import type {
  AppNotification,
  Course,
  NotificationTargetType,
  NotificationType,
  Student,
} from '@/types';

import { getFriendlyErrorMessage } from '@/lib/errors';
const notificationSchema = z.object({
  title: z.string().trim().min(2, 'Title is required').max(140),
  message: z.string().trim().min(5, 'Message is required').max(1000),
  type: z.enum([
    'new_course',
    'course_assigned',
    'notes_uploaded',
    'general_update',
  ]),
  targetType: z.enum(['all_students', 'selected_students', 'course_students']),
  targetCourseId: z.string().optional(),
});

type NotificationFormValues = z.infer<typeof notificationSchema>;

const TYPE_LABELS: Record<NotificationType, string> = {
  new_course: 'New Course Available',
  course_assigned: 'New Course Assigned',
  notes_uploaded: 'New PDF Notes Uploaded',
  announcement: 'Legacy Notice',
  general_update: 'General Learning Update',
};

const CREATABLE_NOTIFICATION_TYPES: Array<{ value: NotificationFormValues['type']; label: string }> = [
  { value: 'new_course', label: 'New Course Available' },
  { value: 'course_assigned', label: 'New Course Assigned' },
  { value: 'notes_uploaded', label: 'New PDF Notes Uploaded' },
  { value: 'general_update', label: 'General Learning Update' },
];

export default function AdminNotificationsPage() {
  const { admin } = useAdminAuth();
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [selectedStudentIds, setSelectedStudentIds] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<NotificationFormValues>({
    resolver: zodResolver(notificationSchema),
    defaultValues: {
      title: '',
      message: '',
      type: 'general_update',
      targetType: 'all_students',
      targetCourseId: '',
    },
  });

  const targetType = watch('targetType');

  const loadData = async () => {
    setIsLoading(true);
    try {
      const [notifList, courseList, studentList] = await Promise.all([
        repositories.notifications.getAllNotifications(),
        repositories.courses.getAllCourses(),
        repositories.students.getAllStudents(),
      ]);
      setNotifications(notifList);
      setCourses(courseList);
      setStudents(studentList);
    } catch (err) {
      toast.error(getFriendlyErrorMessage(err, 'Failed to load notifications.'));
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const toggleStudent = (id: string) => {
    setSelectedStudentIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const onSubmit = async (values: NotificationFormValues) => {
    if (values.targetType === 'selected_students' && selectedStudentIds.length === 0) {
      toast.error('Please select at least one student.');
      return;
    }
    if (values.targetType === 'course_students' && !values.targetCourseId) {
      toast.error('Please select a target course.');
      return;
    }

    try {
      await repositories.notifications.sendNotification({
        title: values.title,
        message: values.message,
        type: values.type,
        targetType: values.targetType,
        targetStudentIds:
          values.targetType === 'selected_students' ? selectedStudentIds : undefined,
        targetCourseId:
          values.targetType === 'course_students' ? values.targetCourseId : undefined,
        createdBy: admin?.email || 'admin',
      });
      toast.success('Push notification sent successfully');
      reset({
        title: '',
        message: '',
        type: 'general_update',
        targetType: 'all_students',
        targetCourseId: '',
      });
      setSelectedStudentIds([]);
      await loadData();
    } catch (err) {
      toast.error(getFriendlyErrorMessage(err, 'Failed to send notification.'));
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Notifications Management
        </h1>
        <p className="text-sm text-muted-foreground">
          Send event-driven push notifications to all students, course enrollees, or selected learners.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-5">
        {/* Send Form */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Compose Notification</CardTitle>
            <CardDescription>
              Deliver an immediate learning update to the Flutter Android app.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              <div className="space-y-1.5">
                <Label>Notification Type</Label>
                <Select
                  value={watch('type')}
                  onValueChange={(v) =>
                    setValue('type', v as NotificationFormValues['type'])
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {CREATABLE_NOTIFICATION_TYPES.map((item) => (
                      <SelectItem key={item.value} value={item.value}>
                        {item.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="notif-title">Notification Title</Label>
                <Input
                  id="notif-title"
                  placeholder="e.g. New PDF Notes Uploaded"
                  {...register('title')}
                />
                {errors.title ? (
                  <p className="text-xs text-destructive">{errors.title.message}</p>
                ) : null}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="notif-msg">Notification Message</Label>
                <Textarea
                  id="notif-msg"
                  rows={3}
                  placeholder="Enter your course or study note update…"
                  {...register('message')}
                />
                {errors.message ? (
                  <p className="text-xs text-destructive">{errors.message.message}</p>
                ) : null}
              </div>

              <div className="space-y-1.5">
                <Label>Target Audience</Label>
                <Select
                  value={targetType}
                  onValueChange={(v: NotificationTargetType) =>
                    setValue('targetType', v)
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all_students">All Active Students</SelectItem>
                    <SelectItem value="course_students">
                      Students Assigned to a Course
                    </SelectItem>
                    <SelectItem value="selected_students">Selected Students</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {targetType === 'course_students' ? (
                <div className="space-y-1.5">
                  <Label>Select Course</Label>
                  <Select
                    value={watch('targetCourseId') || ''}
                    onValueChange={(v) => setValue('targetCourseId', v)}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Choose a course" />
                    </SelectTrigger>
                    <SelectContent>
                      {courses.map((c) => (
                        <SelectItem key={c.id} value={c.id}>
                          {c.title}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              ) : null}

              {targetType === 'selected_students' ? (
                <div className="space-y-2">
                  <Label>Select Students ({selectedStudentIds.length} selected)</Label>
                  <div className="max-h-48 space-y-2 overflow-y-auto rounded-lg border border-border p-3">
                    {students.map((s) => (
                      <label
                        key={s.id}
                        className="flex cursor-pointer items-center gap-2.5 text-xs"
                      >
                        <Checkbox
                          checked={selectedStudentIds.includes(s.id)}
                          onCheckedChange={() => toggleStudent(s.id)}
                        />
                        <span className="font-medium text-slate-900">{s.fullName}</span>
                        <span className="text-muted-foreground">{s.mobileNumber}</span>
                      </label>
                    ))}
                  </div>
                </div>
              ) : null}

              <Button type="submit" className="w-full" disabled={isSubmitting}>
                <Send className="h-4 w-4" />
                {isSubmitting ? 'Sending Push Notification…' : 'Send Notification'}
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* History */}
        <Card className="lg:col-span-3 overflow-hidden">
          <CardHeader>
            <CardTitle>Notification History</CardTitle>
            <CardDescription>
              Log of push notifications dispatched from the LMS Admin Panel.
            </CardDescription>
          </CardHeader>
          <CardContent className="p-0">
            {isLoading ? (
              <div className="p-6">
                <TableSkeleton rows={4} />
              </div>
            ) : notifications.length === 0 ? (
              <div className="p-6">
                <EmptyState
                  icon={Bell}
                  title="No notifications sent yet"
                  description="Use the form on the left to send your first push notification."
                />
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Notification</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Target</TableHead>
                    <TableHead>Sent</TableHead>
                    <TableHead>Date</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {notifications.map((n) => (
                    <TableRow key={n.id}>
                      <TableCell>
                        <p className="font-semibold text-slate-900">{n.title}</p>
                        <p className="line-clamp-2 max-w-xs text-xs text-muted-foreground">
                          {n.message}
                        </p>
                      </TableCell>
                      <TableCell>
                        <Badge variant="secondary">
                          {TYPE_LABELS[n.type] || n.type}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-xs text-slate-600">
                        {n.targetType === 'all_students'
                          ? 'All Students'
                          : n.targetType === 'course_students'
                            ? 'Course Enrollees'
                            : `${n.targetStudentIds?.length ?? 0} Selected`}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1.5">
                          <StatusBadge status={n.status} />
                          <span className="text-xs text-muted-foreground">
                            ({n.sentCount})
                          </span>
                        </div>
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">
                        {formatDateTime(n.createdAt)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
