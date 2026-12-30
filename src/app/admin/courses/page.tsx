'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  BookOpen,
  Edit3,
  Eye,
  EyeOff,
  ListVideo,
  Plus,
  Search,
  Trash2,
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
import { Switch } from '@/components/ui/switch';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Textarea } from '@/components/ui/textarea';
import { revalidatePublicWebsite } from '@/lib/adminRevalidate';
import { getFriendlyErrorMessage } from '@/lib/errors';
import { formatDate } from '@/lib/utils';
import { repositories } from '@/services/repositories';
import type { Course } from '@/types';

const courseSchema = z.object({
  title: z.string().trim().min(3, 'Course title is required'),
  category: z.string().trim().min(2, 'Category is required'),
  priceLabel: z.string().trim().min(1, 'Fee / Price label is required'),
  isDemoCourse: z.boolean(),
  instructorName: z.string().trim().min(2, 'Instructor name is required'),
  instructorRole: z.string().trim().min(2, 'Instructor role is required'),
  shortDescription: z.string().trim().min(10, 'Short description is required'),
  fullDescription: z.string().trim().min(20, 'Full description is required'),
  thumbnailUrl: z.string().trim().min(1, 'Thumbnail URL is required'),
  status: z.enum(['draft', 'published', 'inactive']),
  isPublic: z.boolean(),
  isFeatured: z.boolean(),
  level: z.enum(['Beginner', 'Intermediate', 'Advanced']),
  durationLabel: z.string().trim().min(2, 'Duration label is required'),
  learningMode: z.string().trim().optional(),
  suitableAudience: z.string().trim().optional(),
  learningOutcomesText: z.string().optional(),
});

type CourseFormValues = z.infer<typeof courseSchema>;

const PAGE_SIZE = 8;

interface ParsedDuration {
  isCustom: boolean;
  unitCount: string;
  unitWord: 'Folders' | 'Lessons';
  hours: string;
  minutes: string;
  customText: string;
}

function parseDurationLabel(raw?: string): ParsedDuration {
  const text = (raw ?? '').trim();
  if (!text) {
    return {
      isCustom: false,
      unitCount: '',
      unitWord: 'Folders',
      hours: '',
      minutes: '',
      customText: '',
    };
  }

  // Matches e.g. "2 Folders • 2h 15m", "6 Lessons • 3h", "2h 15m", "45 min"
  const unitMatch = text.match(/(\d+)\s*(folder|folders|lesson|lessons)/i);
  const hoursMatch = text.match(/(\d+)\s*(?:h|hr|hrs|hour|hours)\b/i);
  const minsMatch = text.match(/(\d+)\s*(?:m|min|mins|minute|minutes)\b/i);

  if (unitMatch || hoursMatch || minsMatch) {
    return {
      isCustom: false,
      unitCount: unitMatch ? unitMatch[1] : '',
      unitWord:
        unitMatch && /lesson/i.test(unitMatch[2]) ? 'Lessons' : 'Folders',
      hours: hoursMatch ? hoursMatch[1] : '',
      minutes: minsMatch ? minsMatch[1] : '',
      customText: text,
    };
  }

  return {
    isCustom: true,
    unitCount: '',
    unitWord: 'Folders',
    hours: '',
    minutes: '',
    customText: text,
  };
}

function composeDurationLabel(parts: ParsedDuration): string {
  if (parts.isCustom) return parts.customText.trim();

  const segments: string[] = [];
  const countNum = Number(parts.unitCount);
  if (parts.unitCount.trim() && Number.isFinite(countNum) && countNum > 0) {
    const singular = parts.unitWord === 'Lessons' ? 'Lesson' : 'Folder';
    segments.push(`${countNum} ${countNum === 1 ? singular : parts.unitWord}`);
  }

  const hrsNum = Number(parts.hours) || 0;
  const minsNum = Number(parts.minutes) || 0;
  const timeParts: string[] = [];
  if (hrsNum > 0) timeParts.push(`${hrsNum}h`);
  if (minsNum > 0) timeParts.push(`${minsNum}m`);
  if (timeParts.length > 0) {
    segments.push(timeParts.join(' '));
  }

  return segments.join(' • ');
}

export default function AdminCoursesPage() {
  const [courses, setCourses] = useState<Course[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [page, setPage] = useState(1);

  const [formOpen, setFormOpen] = useState(false);
  const [editingCourse, setEditingCourse] = useState<Course | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Course | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [durationParts, setDurationParts] = useState<ParsedDuration>(() =>
    parseDurationLabel('')
  );

  const updateDurationParts = (patch: Partial<ParsedDuration>) => {
    setDurationParts((prev) => {
      const next = { ...prev, ...patch };
      const composed = composeDurationLabel(next);
      setValue('durationLabel', composed, { shouldValidate: true });
      return next;
    });
  };

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<CourseFormValues>({
    resolver: zodResolver(courseSchema),
    defaultValues: {
      title: '',
      category: 'Hardware & Schematics',
      priceLabel: '₹4,999',
      isDemoCourse: false,
      instructorName: 'Imran Shaikh',
      instructorRole: 'Lead Motherboard Trainer',
      shortDescription: '',
      fullDescription: '',
      thumbnailUrl: '/images/website/courses/course-hardware.jpg',
      status: 'draft',
      isPublic: false,
      isFeatured: false,
      level: 'Beginner',
      durationLabel: '2 Folders • 2h 30m',
      learningMode: 'Android App Video Course',
      suitableAudience: '',
      learningOutcomesText: '',
    },
  });

  const loadCourses = async () => {
    setIsLoading(true);
    try {
      const list = await repositories.courses.getAllCourses();
      setCourses(list);
    } catch (err) {
      toast.error(getFriendlyErrorMessage(err, 'Failed to load courses.'));
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadCourses();
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return courses.filter((c) => {
      const matchesStatus = statusFilter === 'all' || c.status === statusFilter;
      const matchesQuery =
        !q ||
        c.title.toLowerCase().includes(q) ||
        c.shortDescription.toLowerCase().includes(q);
      return matchesStatus && matchesQuery;
    });
  }, [courses, search, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const paginated = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const openCreateModal = () => {
    setEditingCourse(null);
    reset({
      title: '',
      category: 'Hardware & Schematics',
      priceLabel: '₹4,999',
      isDemoCourse: false,
      instructorName: 'Imran Shaikh',
      instructorRole: 'Lead Motherboard Trainer',
      shortDescription: '',
      fullDescription: '',
      thumbnailUrl: '/images/website/courses/course-hardware.jpg',
      status: 'draft',
      isPublic: false,
      isFeatured: false,
      level: 'Beginner',
      durationLabel: 'Self-paced',
      learningMode: 'Android App Video Course',
      suitableAudience: '',
      learningOutcomesText: '',
    });
    setDurationParts({
      isCustom: false,
      unitCount: '',
      unitWord: 'Folders',
      hours: '',
      minutes: '',
      customText: '',
    });
    setValue('durationLabel', '', { shouldValidate: false });
    setFormOpen(true);
  };

  const openEditModal = (course: Course) => {
    setEditingCourse(course);
    const parsedDuration = parseDurationLabel(course.durationLabel);
    setDurationParts(parsedDuration);
    reset({
      title: course.title,
      category: course.category || 'Hardware & Schematics',
      priceLabel: course.priceLabel || '₹4,999',
      isDemoCourse: Boolean(course.isDemoCourse),
      instructorName: course.instructorName || 'Imran Shaikh',
      instructorRole: course.instructorRole || 'Lead Motherboard Trainer',
      shortDescription: course.shortDescription,
      fullDescription: course.fullDescription,
      thumbnailUrl: course.thumbnailUrl,
      status: course.status,
      isPublic: course.isPublic,
      isFeatured: course.isFeatured,
      level: course.level,
      durationLabel: course.durationLabel,
      learningMode: course.learningMode || 'Android App Video Course',
      suitableAudience: course.suitableAudience || '',
      learningOutcomesText: (course.learningOutcomes ?? []).join('\n'),
    });
    setFormOpen(true);
  };

  const onSubmit = async (values: CourseFormValues) => {
    try {
      const { learningOutcomesText, ...rest } = values;
      const learningOutcomes = (learningOutcomesText ?? '')
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean);
      const payload = {
        ...rest,
        learningOutcomes,
        suitableAudience: rest.suitableAudience?.trim() || '',
        learningMode: rest.learningMode?.trim() || '',
      };
      if (editingCourse) {
        await repositories.courses.updateCourse(editingCourse.id, payload);
        toast.success('Course updated successfully');
      } else {
        await repositories.courses.createCourse(payload);
        toast.success('Course created successfully');
      }
      setFormOpen(false);
      void revalidatePublicWebsite(['/', '/courses', '/sitemap.xml']);
      await loadCourses();
    } catch (err) {
      toast.error(getFriendlyErrorMessage(err, 'Failed to save course. Please check the details and try again.'));
    }
  };

  const handleTogglePublish = async (course: Course) => {
    const nextStatus = course.status === 'published' ? 'draft' : 'published';
    try {
      await repositories.courses.updateCourse(course.id, { status: nextStatus });
      toast.success(
        nextStatus === 'published' ? 'Course published' : 'Course moved to draft'
      );
      void revalidatePublicWebsite(['/', '/courses', `/courses/${course.slug}`, '/sitemap.xml']);
      await loadCourses();
    } catch (err) {
      toast.error(getFriendlyErrorMessage(err, 'Unable to update course status.'));
    }
  };

  const handleTogglePublic = async (course: Course) => {
    try {
      await repositories.courses.updateCourse(course.id, {
        isPublic: !course.isPublic,
      });
      toast.success(
        !course.isPublic
          ? 'Course is now publicly visible on website'
          : 'Course hidden from public website'
      );
      void revalidatePublicWebsite(['/', '/courses', `/courses/${course.slug}`, '/sitemap.xml']);
      await loadCourses();
    } catch (err) {
      toast.error(getFriendlyErrorMessage(err, 'Visibility update failed.'));
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleteLoading(true);
    try {
      await repositories.courses.deleteCourse(deleteTarget.id);
      toast.success('Course and its lessons/notes removed');
      setDeleteTarget(null);
      void revalidatePublicWebsite(['/', '/courses', '/sitemap.xml']);
      await loadCourses();
    } catch (err) {
      toast.error(getFriendlyErrorMessage(err, 'Failed to delete course.'));
    } finally {
      setDeleteLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Course &amp; Lesson Management
          </h1>
          <p className="text-sm text-muted-foreground">
            Create courses, configure public visibility, and manage sequential Unlisted YouTube video lessons.
          </p>
        </div>
        <Button onClick={openCreateModal}>
          <Plus className="h-4 w-4" />
          Create Course
        </Button>
      </div>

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
              placeholder="Search courses by title or description…"
              className="pl-9"
            />
          </div>
          <div className="w-full sm:w-48">
            <Select
              value={statusFilter}
              onValueChange={(v) => {
                setStatusFilter(v);
                setPage(1);
              }}
            >
              <SelectTrigger>
                <SelectValue placeholder="Filter status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Statuses</SelectItem>
                <SelectItem value="published">Published</SelectItem>
                <SelectItem value="draft">Draft</SelectItem>
                <SelectItem value="inactive">Inactive</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {isLoading ? (
        <TableSkeleton rows={5} />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={BookOpen}
          title="No courses found"
          description="Create your first course to start adding video lessons and PDF notes."
          action={
            <Button onClick={openCreateModal}>
              <Plus className="h-4 w-4" />
              Create Course
            </Button>
          }
        />
      ) : (
        <Card className="overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Course</TableHead>
                <TableHead>Fee &amp; Track</TableHead>
                <TableHead>Content / Enrolled</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Public Site</TableHead>
                <TableHead>Updated</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {paginated.map((course) => (
                <TableRow key={course.id}>
                  <TableCell>
                    <div className="flex items-center gap-3">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={course.thumbnailUrl}
                        alt={course.title}
                        className="h-11 w-16 shrink-0 rounded-md object-cover bg-slate-100"
                      />
                      <div className="min-w-0">
                        <p className="font-semibold text-slate-900">{course.title}</p>
                        <p className="line-clamp-1 max-w-xs text-xs text-muted-foreground">
                          {course.shortDescription}
                        </p>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge variant={course.isDemoCourse ? 'info' : 'secondary'}>
                        {course.isDemoCourse ? `DEMO • ${course.priceLabel}` : course.priceLabel}
                      </Badge>
                      <Badge variant="outline" className="text-[11px]">
                        {course.level}
                      </Badge>
                    </div>
                    <p className="mt-1 text-[11px] text-muted-foreground">
                      {course.category}
                    </p>
                  </TableCell>
                  <TableCell className="text-xs text-slate-700">
                    <p className="font-medium">
                      {course.folderCount ?? 0} Folders • {course.lessonCount} Videos
                    </p>
                    <p className="text-muted-foreground">{course.enrolledCount} Students</p>
                  </TableCell>
                  <TableCell>
                    <button
                      type="button"
                      onClick={() => handleTogglePublish(course)}
                      className="cursor-pointer"
                      title="Click to toggle Published/Draft"
                    >
                      <StatusBadge status={course.status} />
                    </button>
                  </TableCell>
                  <TableCell>
                    <Button
                      size="sm"
                      variant="ghost"
                      className="h-7 px-2 text-xs"
                      onClick={() => handleTogglePublic(course)}
                    >
                      {course.isPublic ? (
                        <span className="inline-flex items-center gap-1 text-emerald-700">
                          <Eye className="h-3.5 w-3.5" /> Visible
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-slate-500">
                          <EyeOff className="h-3.5 w-3.5" /> Hidden
                        </span>
                      )}
                    </Button>
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground">
                    {formatDate(course.updatedAt)}
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="inline-flex items-center gap-1">
                      <Button size="sm" variant="outline" asChild>
                        <Link href={`/admin/courses/${course.id}/lessons`}>
                          <ListVideo className="h-3.5 w-3.5" />
                          Folders &amp; Videos
                        </Link>
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => openEditModal(course)}
                        title="Edit course"
                      >
                        <Edit3 className="h-4 w-4" />
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => setDeleteTarget(course)}
                        title="Delete course"
                      >
                        <Trash2 className="h-4 w-4 text-rose-600" />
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

      {/* Create / Edit Course Modal */}
      <Dialog open={formOpen} onOpenChange={setFormOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>
              {editingCourse ? 'Edit Course' : 'Create New Course'}
            </DialogTitle>
            <DialogDescription>
              Configure course metadata, thumbnail, publishing status, and public website visibility.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="course-title">Course Title</Label>
              <Input id="course-title" {...register('title')} />
              {errors.title ? (
                <p className="text-xs text-destructive">{errors.title.message}</p>
              ) : null}
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="course-category">Category / Track</Label>
                <Input
                  id="course-category"
                  placeholder="e.g. Hardware & Schematics"
                  {...register('category')}
                />
                {errors.category ? (
                  <p className="text-xs text-destructive">{errors.category.message}</p>
                ) : null}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="course-price">Fee / Price Label</Label>
                <Input
                  id="course-price"
                  placeholder="e.g. ₹4,999 or ₹199"
                  {...register('priceLabel')}
                />
                {errors.priceLabel ? (
                  <p className="text-xs text-destructive">{errors.priceLabel.message}</p>
                ) : null}
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="course-instructor">Instructor Name</Label>
                <Input id="course-instructor" {...register('instructorName')} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="course-role">Instructor Role</Label>
                <Input id="course-role" {...register('instructorRole')} />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>Status</Label>
                <Select
                  value={watch('status')}
                  onValueChange={(v: Course['status']) => setValue('status', v)}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="draft">Draft</SelectItem>
                    <SelectItem value="published">Published</SelectItem>
                    <SelectItem value="inactive">Inactive</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label>Difficulty Level</Label>
                <Select
                  value={watch('level')}
                  onValueChange={(v: Course['level']) => setValue('level', v)}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Beginner">Beginner</SelectItem>
                    <SelectItem value="Intermediate">Intermediate</SelectItem>
                    <SelectItem value="Advanced">Advanced</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Label className="text-sm font-semibold text-slate-900">
                  Course Duration Label
                </Label>
                <button
                  type="button"
                  className="text-xs font-medium text-primary hover:underline cursor-pointer"
                  onClick={() =>
                    updateDurationParts({
                      isCustom: !durationParts.isCustom,
                      customText:
                        composeDurationLabel(durationParts) ||
                        durationParts.customText,
                    })
                  }
                >
                  {durationParts.isCustom
                    ? 'Use structured fields'
                    : 'Use custom text'}
                </button>
              </div>

              {durationParts.isCustom ? (
                <Input
                  placeholder="e.g. Self-paced or 4 Weeks"
                  value={durationParts.customText}
                  onChange={(e) =>
                    updateDurationParts({ customText: e.target.value })
                  }
                />
              ) : (
                <div className="grid gap-3 sm:grid-cols-4">
                  <div className="space-y-1">
                    <Label
                      htmlFor="dur-count"
                      className="text-xs text-muted-foreground"
                    >
                      Count (Optional)
                    </Label>
                    <Input
                      id="dur-count"
                      type="number"
                      min={0}
                      placeholder="e.g. 2"
                      value={durationParts.unitCount}
                      onChange={(e) =>
                        updateDurationParts({
                          unitCount: e.target.value.replace(/\D/g, ''),
                        })
                      }
                    />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs text-muted-foreground">Unit</Label>
                    <Select
                      value={durationParts.unitWord}
                      onValueChange={(v: 'Folders' | 'Lessons') =>
                        updateDurationParts({ unitWord: v })
                      }
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Folders">Folders</SelectItem>
                        <SelectItem value="Lessons">Lessons</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1">
                    <Label
                      htmlFor="dur-hours"
                      className="text-xs text-muted-foreground"
                    >
                      Hours
                    </Label>
                    <Input
                      id="dur-hours"
                      type="number"
                      min={0}
                      placeholder="e.g. 2"
                      value={durationParts.hours}
                      onChange={(e) =>
                        updateDurationParts({
                          hours: e.target.value.replace(/\D/g, ''),
                        })
                      }
                    />
                  </div>
                  <div className="space-y-1">
                    <Label
                      htmlFor="dur-mins"
                      className="text-xs text-muted-foreground"
                    >
                      Minutes
                    </Label>
                    <Input
                      id="dur-mins"
                      type="number"
                      min={0}
                      max={59}
                      placeholder="e.g. 15"
                      value={durationParts.minutes}
                      onChange={(e) => {
                        const digits = e.target.value.replace(/\D/g, '');
                        const capped =
                          digits && Number(digits) > 59 ? '59' : digits;
                        updateDurationParts({ minutes: capped });
                      }}
                    />
                  </div>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5 text-xs">
                <span className="text-muted-foreground">
                  Preview:{' '}
                  <strong className="text-slate-900">
                    {composeDurationLabel(durationParts) || '—'}
                  </strong>
                </span>
                {errors.durationLabel ? (
                  <p className="text-xs text-destructive">
                    {errors.durationLabel.message}
                  </p>
                ) : null}
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="course-thumb">Thumbnail Image URL</Label>
              <Input
                id="course-thumb"
                placeholder="/images/website/courses/course-hardware.jpg or https://..."
                {...register('thumbnailUrl')}
              />
              {errors.thumbnailUrl ? (
                <p className="text-xs text-destructive">{errors.thumbnailUrl.message}</p>
              ) : null}
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="course-mode">Learning Mode (Optional)</Label>
                <Input
                  id="course-mode"
                  placeholder="e.g. Android App Video Course"
                  {...register('learningMode')}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="course-audience">Suitable Audience (Optional)</Label>
                <Input
                  id="course-audience"
                  placeholder="e.g. Beginners & repair shop technicians"
                  {...register('suitableAudience')}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="course-outcomes">
                Learning Outcomes (One per line, optional)
              </Label>
              <Textarea
                id="course-outcomes"
                rows={3}
                placeholder={'Perform cold testing & read diode values\nIsolate primary power rail shorts'}
                {...register('learningOutcomesText')}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="course-short">Short Description</Label>
              <Textarea id="course-short" rows={2} {...register('shortDescription')} />
              {errors.shortDescription ? (
                <p className="text-xs text-destructive">
                  {errors.shortDescription.message}
                </p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="course-full">Full Description</Label>
              <Textarea id="course-full" rows={4} {...register('fullDescription')} />
              {errors.fullDescription ? (
                <p className="text-xs text-destructive">
                  {errors.fullDescription.message}
                </p>
              ) : null}
            </div>

            <div className="grid gap-4 rounded-xl border border-border bg-slate-50 p-4 sm:grid-cols-3">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-medium">Starter Demo Class</p>
                  <p className="text-xs text-muted-foreground">
                    Mark as Demo Class (shown on app welcome)
                  </p>
                </div>
                <Switch
                  checked={watch('isDemoCourse')}
                  onCheckedChange={(checked) => setValue('isDemoCourse', checked)}
                />
              </div>

              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-medium">Public Website Visibility</p>
                  <p className="text-xs text-muted-foreground">
                    Show on public /courses page (when Published)
                  </p>
                </div>
                <Switch
                  checked={watch('isPublic')}
                  onCheckedChange={(checked) => setValue('isPublic', checked)}
                />
              </div>

              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-medium">Featured on Home Page</p>
                  <p className="text-xs text-muted-foreground">
                    Highlight in Home page featured courses
                  </p>
                </div>
                <Switch
                  checked={watch('isFeatured')}
                  onCheckedChange={(checked) => setValue('isFeatured', checked)}
                />
              </div>
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setFormOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? 'Saving…' : editingCourse ? 'Update Course' : 'Create Course'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title="Delete Course?"
        description={`Deleting "${deleteTarget?.title}" will permanently remove this course along with all its lessons, course notes, and student course assignments.`}
        confirmLabel="Delete Course"
        isLoading={deleteLoading}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
