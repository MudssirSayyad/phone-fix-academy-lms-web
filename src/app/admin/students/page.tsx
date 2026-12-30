'use client';

import { useEffect, useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  CheckCircle2,
  Copy,
  Edit3,
  Eye,
  KeyRound,
  MessageCircle,
  Plus,
  RefreshCw,
  Search,
  ShieldAlert,
  Smartphone,
  UserCheck,
  Users,
  UserX,
} from 'lucide-react';
import { toast } from 'sonner';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { EmptyState } from '@/components/common/EmptyState';
import { TableSkeleton } from '@/components/common/LoadingSkeleton';
import { PaginationControls } from '@/components/common/PaginationControls';
import { StatusBadge } from '@/components/common/StatusBadge';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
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
import { formatDate, formatDateTime } from '@/lib/utils';
import { repositories } from '@/services/repositories';
import type { Course, Student } from '@/types';

import { getFriendlyErrorMessage } from '@/lib/errors';
const studentSchema = z.object({
  fullName: z.string().trim().min(2, 'Full name is required'),
  mobileNumber: z.string().trim().min(8, 'Valid mobile number is required'),
  email: z.string().trim().email('Invalid email').optional().or(z.literal('')),
  password: z.string().optional(),
  status: z.enum(['active', 'inactive']),
});

type StudentFormValues = z.infer<typeof studentSchema>;

const PAGE_SIZE = 8;

export default function AdminStudentsPage() {
  const [students, setStudents] = useState<Student[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [page, setPage] = useState(1);

  const [formOpen, setFormOpen] = useState(false);
  const [editingStudent, setEditingStudent] = useState<Student | null>(null);
  const [detailStudent, setDetailStudent] = useState<Student | null>(null);
  const [deactivateDeviceStudent, setDeactivateDeviceStudent] =
    useState<Student | null>(null);
  const [resetPasswordStudent, setResetPasswordStudent] =
    useState<Student | null>(null);
  const [resetPasswordResult, setResetPasswordResult] = useState<{
    studentName: string;
    mobileNumber: string;
    defaultPassword: string;
    expiresAt?: string;
  } | null>(null);
  const [actionLoading, setActionLoading] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<StudentFormValues>({
    resolver: zodResolver(studentSchema),
    defaultValues: {
      fullName: '',
      mobileNumber: '',
      email: '',
      password: '',
      status: 'active',
    },
  });

  const loadData = async () => {
    setIsLoading(true);
    try {
      const [stuList, courseList] = await Promise.all([
        repositories.students.getAllStudents(),
        repositories.courses.getAllCourses(),
      ]);
      setStudents(stuList);
      setCourses(courseList);
      if (detailStudent) {
        const refreshed = stuList.find((s) => s.id === detailStudent.id) ?? null;
        setDetailStudent(refreshed);
      }
    } catch (err) {
      toast.error(getFriendlyErrorMessage(err, 'Failed to load students.'));
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return students.filter((s) => {
      const matchesStatus = statusFilter === 'all' || s.status === statusFilter;
      const matchesQuery =
        !q ||
        s.fullName.toLowerCase().includes(q) ||
        s.mobileNumber.toLowerCase().includes(q);
      return matchesStatus && matchesQuery;
    });
  }, [students, search, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const paginated = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const openCreateModal = () => {
    setEditingStudent(null);
    reset({
      fullName: '',
      mobileNumber: '',
      email: '',
      password: '',
      status: 'active',
    });
    setFormOpen(true);
  };

  const openEditModal = (student: Student) => {
    setEditingStudent(student);
    reset({
      fullName: student.fullName,
      mobileNumber: student.mobileNumber,
      email: student.email ?? '',
      password: '',
      status: student.status,
    });
    setFormOpen(true);
  };

  const onSubmit = async (values: StudentFormValues) => {
    try {
      if (editingStudent) {
        await repositories.students.updateStudent(editingStudent.id, {
          fullName: values.fullName,
          mobileNumber: values.mobileNumber,
          email: values.email || undefined,
          status: values.status,
        });
        toast.success('Student details updated');
      } else {
        if (!values.password || values.password.length < 6) {
          toast.error('Initial password (at least 6 characters) is required for new students.');
          return;
        }
        await repositories.students.createStudent({
          fullName: values.fullName,
          mobileNumber: values.mobileNumber,
          email: values.email || undefined,
          password: values.password,
          status: values.status,
        });
        toast.success('Student account created');
      }
      setFormOpen(false);
      await loadData();
    } catch (err) {
      toast.error(getFriendlyErrorMessage(err, 'Unable to save student.'));
    }
  };

  const handleToggleAccountStatus = async (student: Student) => {
    const nextStatus = student.status === 'active' ? 'inactive' : 'active';
    try {
      await repositories.students.setStudentStatus(student.id, nextStatus);
      toast.success(
        `Student account ${nextStatus === 'active' ? 'activated' : 'deactivated'}`
      );
      await loadData();
    } catch (err) {
      toast.error(getFriendlyErrorMessage(err, 'Failed to update status.'));
    }
  };

  const handleDeactivateDevice = async () => {
    if (!deactivateDeviceStudent) return;
    setActionLoading(true);
    try {
      await repositories.devices.deactivateDevice(deactivateDeviceStudent.id);
      toast.success('Student device deactivated');
      setDeactivateDeviceStudent(null);
      await loadData();
    } catch (err) {
      toast.error(getFriendlyErrorMessage(err, 'Failed to deactivate device.'));
    } finally {
      setActionLoading(false);
    }
  };

  const handleReactivateDevice = async (student: Student) => {
    try {
      await repositories.devices.reactivateOnNewDevice(student.id);
      toast.success('Student device reactivated');
      await loadData();
    } catch (err) {
      toast.error(getFriendlyErrorMessage(err, 'Failed to reactivate device.'));
    }
  };

  const buildPasswordResetWhatsAppUrl = (
    mobileNumber: string,
    studentName: string,
    tempPassword: string,
    expiresAt?: string
  ) => {
    const digits = mobileNumber.replace(/\D/g, '');
    const waPhone =
      digits.length === 10 ? `91${digits}` : digits.startsWith('91') ? digits : digits;
    const expiryNote = expiresAt
      ? `\nValid until: ${formatDateTime(expiresAt)} (24 hours)`
      : '';
    const message =
      `Hello ${studentName},\n\n` +
      `Your Phone Fix Academy student password has been reset by the Admin.\n\n` +
      `Mobile Number: ${mobileNumber}\n` +
      `Temporary Password: ${tempPassword}` +
      `${expiryNote}\n\n` +
      `Please log in to the Phone Fix Academy app using this temporary password. You will be asked to set your own new password right after logging in.`;
    return `https://wa.me/${waPhone}?text=${encodeURIComponent(message)}`;
  };

  const handleConfirmResetPassword = async () => {
    if (!resetPasswordStudent) return;
    setActionLoading(true);
    try {
      const result = await repositories.students.resetStudentPassword(
        resetPasswordStudent.id
      );
      setResetPasswordStudent(null);
      setResetPasswordResult({
        studentName: result.studentName,
        mobileNumber: result.mobileNumber,
        defaultPassword: result.defaultPassword,
        expiresAt: result.expiresAt,
      });
      const waUrl = buildPasswordResetWhatsAppUrl(
        result.mobileNumber,
        result.studentName,
        result.defaultPassword,
        result.expiresAt
      );
      if (waUrl && typeof window !== 'undefined') {
        window.open(waUrl, '_blank', 'noopener,noreferrer');
      }
      toast.success('Password reset & active device sessions logged out.');
      await loadData();
    } catch (err) {
      toast.error(getFriendlyErrorMessage(err, 'Password reset failed.'));
    } finally {
      setActionLoading(false);
    }
  };

  const courseTitleMap = useMemo(
    () => new Map(courses.map((c) => [c.id, c.title])),
    [courses]
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Student Management
          </h1>
          <p className="text-sm text-muted-foreground">
            Manage registered students, account statuses, assigned courses, progress, and bound devices.
          </p>
        </div>
        <Button onClick={openCreateModal}>
          <Plus className="h-4 w-4" />
          Add Student
        </Button>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="flex flex-col gap-3 pt-6 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search students by name or mobile number…"
              className="pl-9"
            />
          </div>
          <div className="w-full sm:w-48">
            <Select
              value={statusFilter}
              onValueChange={(val) => {
                setStatusFilter(val);
                setPage(1);
              }}
            >
              <SelectTrigger>
                <SelectValue placeholder="Account status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Statuses</SelectItem>
                <SelectItem value="active">Active</SelectItem>
                <SelectItem value="inactive">Inactive</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Students Table */}
      {isLoading ? (
        <TableSkeleton rows={6} />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No students found"
          description="No students matched your search or filter criteria."
          action={
            <Button onClick={openCreateModal}>
              <Plus className="h-4 w-4" />
              Add First Student
            </Button>
          }
        />
      ) : (
        <Card className="overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Student</TableHead>
                <TableHead>Registered</TableHead>
                <TableHead>Account</TableHead>
                <TableHead>Courses</TableHead>
                <TableHead>Device Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {paginated.map((student) => (
                <TableRow key={student.id}>
                  <TableCell>
                    <p className="font-semibold text-slate-900">{student.fullName}</p>
                    <p className="text-xs text-muted-foreground">{student.mobileNumber}</p>
                  </TableCell>
                  <TableCell className="text-xs text-slate-600">
                    {formatDate(student.registrationDate)}
                  </TableCell>
                  <TableCell>
                    <StatusBadge status={student.status} />
                  </TableCell>
                  <TableCell>
                    <Badge variant="secondary">
                      {student.assignedCourseIds.length} Assigned
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <div className="space-y-1">
                      <StatusBadge status={student.deviceStatus} />
                      {student.activeDeviceName ? (
                        <p className="text-xs text-muted-foreground">
                          {student.activeDeviceName}
                        </p>
                      ) : null}
                    </div>
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="inline-flex items-center gap-1">
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => setDetailStudent(student)}
                        title="View student details"
                      >
                        <Eye className="h-4 w-4" />
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => openEditModal(student)}
                        title="Edit student"
                      >
                        <Edit3 className="h-4 w-4" />
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => setResetPasswordStudent(student)}
                        title="Generate secure temporary password & force logout"
                      >
                        <KeyRound className="h-4 w-4 text-amber-600" />
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => handleToggleAccountStatus(student)}
                        title={
                          student.status === 'active'
                            ? 'Deactivate student account'
                            : 'Activate student account'
                        }
                      >
                        {student.status === 'active' ? (
                          <UserX className="h-4 w-4 text-rose-600" />
                        ) : (
                          <UserCheck className="h-4 w-4 text-emerald-600" />
                        )}
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          <PaginationControls
            currentPage={page}
            totalPages={totalPages}
            totalItems={filtered.length}
            pageSize={PAGE_SIZE}
            onPageChange={setPage}
          />
        </Card>
      )}

      {/* Create / Edit Modal */}
      <Dialog open={formOpen} onOpenChange={setFormOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {editingStudent ? 'Edit Student Information' : 'Add New Student'}
            </DialogTitle>
            <DialogDescription>
              {editingStudent
                ? 'Update student contact details or account status. Passwords are never exposed.'
                : 'Create a student account compatible with mobile number + password login in the Flutter app.'}
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="stu-name">Full Name</Label>
              <Input id="stu-name" {...register('fullName')} />
              {errors.fullName ? (
                <p className="text-xs text-destructive">{errors.fullName.message}</p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="stu-mobile">Mobile Number</Label>
              <Input id="stu-mobile" placeholder="+91 7350556242" {...register('mobileNumber')} />
              {errors.mobileNumber ? (
                <p className="text-xs text-destructive">{errors.mobileNumber.message}</p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="stu-email">Email Address (Optional)</Label>
              <Input id="stu-email" type="email" {...register('email')} />
              {errors.email ? (
                <p className="text-xs text-destructive">{errors.email.message}</p>
              ) : null}
            </div>

            {!editingStudent ? (
              <div className="space-y-1.5">
                <Label htmlFor="stu-password">Initial App Login Password</Label>
                <Input
                  id="stu-password"
                  type="password"
                  placeholder="Minimum 6 characters (stored hashed server-side)"
                  {...register('password')}
                />
              </div>
            ) : null}

            <div className="space-y-1.5">
              <Label>Account Status</Label>
              <Select
                value={watch('status')}
                onValueChange={(v: 'active' | 'inactive') => setValue('status', v)}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="active">Active</SelectItem>
                  <SelectItem value="inactive">Inactive</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setFormOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? 'Saving…' : editingStudent ? 'Save Changes' : 'Create Student'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Student Detail Modal */}
      <Dialog
        open={Boolean(detailStudent)}
        onOpenChange={(open) => !open && setDetailStudent(null)}
      >
        <DialogContent className="max-w-2xl">
          {detailStudent ? (
            <>
              <DialogHeader>
                <div className="flex items-center justify-between gap-3 pr-6">
                  <div>
                    <DialogTitle className="text-xl">{detailStudent.fullName}</DialogTitle>
                    <DialogDescription>
                      {detailStudent.mobileNumber}
                      {detailStudent.email ? ` • ${detailStudent.email}` : ''}
                    </DialogDescription>
                  </div>
                  <StatusBadge status={detailStudent.status} />
                </div>
              </DialogHeader>

              <div className="grid gap-4 sm:grid-cols-3 text-sm">
                <div className="rounded-lg border border-border bg-slate-50 p-3">
                  <p className="text-xs text-muted-foreground">Registration Date</p>
                  <p className="mt-1 font-medium">{formatDate(detailStudent.registrationDate)}</p>
                </div>
                <div className="rounded-lg border border-border bg-slate-50 p-3">
                  <p className="text-xs text-muted-foreground">Last Active</p>
                  <p className="mt-1 font-medium">
                    {formatDateTime(detailStudent.lastActiveDate)}
                  </p>
                </div>
                <div className="rounded-lg border border-border bg-slate-50 p-3">
                  <p className="text-xs text-muted-foreground">Account Access</p>
                  <Button
                    size="sm"
                    variant="outline"
                    className="mt-1 h-7 text-xs"
                    onClick={() => handleToggleAccountStatus(detailStudent)}
                  >
                    {detailStudent.status === 'active'
                      ? 'Deactivate Account'
                      : 'Activate Account'}
                  </Button>
                </div>
              </div>

              {/* Device Info Section (No internal device ID displayed) */}
              <div className="rounded-xl border border-border p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 font-semibold text-slate-900">
                    <Smartphone className="h-4 w-4 text-primary" />
                    Registered Device Information
                  </div>
                  <StatusBadge status={detailStudent.deviceStatus} />
                </div>

                {detailStudent.activeDeviceName ? (
                  <div className="grid gap-2 text-sm sm:grid-cols-3">
                    <div>
                      <p className="text-xs text-muted-foreground">Device Name</p>
                      <p className="font-medium">{detailStudent.activeDeviceName}</p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">Model</p>
                      <p className="font-medium">{detailStudent.activeDeviceModel || '—'}</p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">Operating System</p>
                      <p className="font-medium">{detailStudent.activeDeviceOs || '—'}</p>
                    </div>
                  </div>
                ) : (
                  <p className="text-sm text-muted-foreground">
                    No device currently bound to this student account.
                  </p>
                )}

                <div className="flex flex-wrap gap-2 pt-1">
                  {detailStudent.deviceStatus === 'activated' ? (
                    <Button
                      size="sm"
                      variant="destructive"
                      onClick={() => setDeactivateDeviceStudent(detailStudent)}
                    >
                      <ShieldAlert className="h-4 w-4" />
                      Deactivate Device
                    </Button>
                  ) : null}
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => handleReactivateDevice(detailStudent)}
                  >
                    <RefreshCw className="h-4 w-4" />
                    {detailStudent.deviceStatus === 'activated'
                      ? 'Reactivate on New Device'
                      : 'Activate / Reactivate Device'}
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setResetPasswordStudent(detailStudent)}
                  >
                    <KeyRound className="h-4 w-4 text-amber-600" />
                    Reset Password
                  </Button>
                </div>
              </div>

              {/* Assigned Courses & Progress */}
              <div className="space-y-3">
                <h4 className="text-sm font-semibold text-slate-900">
                  Assigned Courses &amp; Progress ({detailStudent.assignedCourseIds.length})
                </h4>
                {detailStudent.assignedCourseIds.length === 0 ? (
                  <p className="text-sm text-muted-foreground">
                    No courses assigned yet. Assign courses from the Assignments page.
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {detailStudent.assignedCourseIds.map((cid) => {
                      const prog = detailStudent.courseProgress[cid];
                      const pct = prog?.percentage ?? 0;
                      const completed = prog?.completedLessonIds.length ?? 0;
                      const total = prog?.totalLessons ?? 0;
                      return (
                        <div
                          key={cid}
                          className="rounded-lg border border-border bg-slate-50/70 p-3"
                        >
                          <div className="flex items-center justify-between text-sm">
                            <span className="font-medium text-slate-900">
                              {courseTitleMap.get(cid) || cid}
                            </span>
                            <span className="inline-flex items-center gap-1 text-xs font-semibold text-primary">
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              {pct}% ({completed}/{total} lessons)
                            </span>
                          </div>
                          <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-200">
                            <div
                              className="h-full rounded-full bg-primary transition-all"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </>
          ) : null}
        </DialogContent>
      </Dialog>

      {/* Deactivate Device Confirmation */}
      <ConfirmDialog
        open={Boolean(deactivateDeviceStudent)}
        onOpenChange={(open) => !open && setDeactivateDeviceStudent(null)}
        title="Deactivate Student Device?"
        description={`This will immediately block ${deactivateDeviceStudent?.fullName}'s current device (${deactivateDeviceStudent?.activeDeviceName || 'registered device'}) from accessing LMS content until reactivated.`}
        confirmLabel="Deactivate Device"
        isLoading={actionLoading}
        onConfirm={handleDeactivateDevice}
      />

      {/* Reset Password Confirmation */}
      <ConfirmDialog
        open={Boolean(resetPasswordStudent)}
        onOpenChange={(open) => !open && setResetPasswordStudent(null)}
        title="Reset Student Password?"
        description={
          resetPasswordStudent
            ? `This will generate a random 12-character temporary password (valid for 24 hours) for ${resetPasswordStudent.fullName} and immediately log out any phone currently signed into this account.`
            : ''
        }
        confirmLabel="Generate Temporary Password"
        isLoading={actionLoading}
        onConfirm={handleConfirmResetPassword}
      />

      {/* Reset Password Result Modal (one-time reveal) */}
      <Dialog
        open={Boolean(resetPasswordResult)}
        onOpenChange={(open) => !open && setResetPasswordResult(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Temporary Password Generated</DialogTitle>
            <DialogDescription>
              Any active mobile session for {resetPasswordResult?.studentName} has been revoked. Copy this one-time temporary password now — it is hashed on the server and will not be shown again.
            </DialogDescription>
          </DialogHeader>
          {resetPasswordResult ? (
            <div className="space-y-3">
              <div className="rounded-xl border border-border bg-slate-50 p-4 space-y-2">
                <p className="text-xs text-muted-foreground">
                  Student: <span className="font-semibold text-slate-900">{resetPasswordResult.studentName}</span> ({resetPasswordResult.mobileNumber})
                </p>
                <div className="flex items-center justify-between gap-2 rounded-lg border border-border bg-white px-3 py-2">
                  <code className="break-all text-base font-bold tracking-wide text-primary">
                    {resetPasswordResult.defaultPassword}
                  </code>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={async () => {
                      await navigator.clipboard.writeText(resetPasswordResult.defaultPassword);
                      toast.success('Temporary password copied!');
                    }}
                  >
                    <Copy className="h-3.5 w-3.5" />
                    Copy
                  </Button>
                </div>
                {resetPasswordResult.expiresAt ? (
                  <p className="text-[11px] text-amber-700">
                    Expires: {formatDateTime(resetPasswordResult.expiresAt)} (24 hours)
                  </p>
                ) : null}
              </div>
              <DialogFooter className="gap-2 sm:gap-2">
                <Button
                  className="bg-emerald-600 text-white hover:bg-emerald-700"
                  asChild
                >
                  <a
                    href={buildPasswordResetWhatsAppUrl(
                      resetPasswordResult.mobileNumber,
                      resetPasswordResult.studentName,
                      resetPasswordResult.defaultPassword,
                      resetPasswordResult.expiresAt
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <MessageCircle className="h-4 w-4" />
                    Send on WhatsApp
                  </a>
                </Button>
                <Button
                  variant="outline"
                  onClick={() => setResetPasswordResult(null)}
                >
                  Done
                </Button>
              </DialogFooter>
            </div>
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  );
}
