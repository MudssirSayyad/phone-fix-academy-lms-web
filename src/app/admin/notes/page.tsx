'use client';

import { useEffect, useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  Edit3,
  FileText,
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Textarea } from '@/components/ui/textarea';
import {
  extractPdfFileName,
  formatDate,
  formatFileSize,
  isValidHttpUrl,
  normalizeOnlinePdfUrl,
} from '@/lib/utils';
import { repositories } from '@/services/repositories';
import type { Course, CourseNote } from '@/types';

import { getFriendlyErrorMessage } from '@/lib/errors';
const noteSchema = z.object({
  courseId: z.string().min(1, 'Please select a course'),
  title: z.string().trim().min(2, 'Title is required'),
  description: z.string().trim().min(5, 'Description is required'),
  pdfUrl: z
    .string()
    .trim()
    .refine(
      (val) => isValidHttpUrl(val),
      'Please enter a valid online PDF URL (https://...)'
    ),
  status: z.enum(['enabled', 'disabled']),
});

type NoteFormValues = z.infer<typeof noteSchema>;

const PAGE_SIZE = 8;

export default function AdminNotesPage() {
  const [notes, setNotes] = useState<CourseNote[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [courseFilter, setCourseFilter] = useState('all');
  const [page, setPage] = useState(1);

  const [formOpen, setFormOpen] = useState(false);
  const [editingNote, setEditingNote] = useState<CourseNote | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<CourseNote | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<NoteFormValues>({
    resolver: zodResolver(noteSchema),
    defaultValues: {
      courseId: '',
      title: '',
      description: '',
      pdfUrl: '',
      status: 'enabled',
    },
  });

  const loadData = async () => {
    setIsLoading(true);
    try {
      const [notesList, courseList] = await Promise.all([
        repositories.notes.getAllNotes(),
        repositories.courses.getAllCourses(),
      ]);
      setNotes(notesList);
      setCourses(courseList);
    } catch (err) {
      toast.error(getFriendlyErrorMessage(err, 'Failed to load notes.'));
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const courseMap = useMemo(
    () => new Map(courses.map((c) => [c.id, c.title])),
    [courses]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return notes.filter((n) => {
      const matchesCourse = courseFilter === 'all' || n.courseId === courseFilter;
      const matchesQuery =
        !q ||
        n.title.toLowerCase().includes(q) ||
        n.fileName.toLowerCase().includes(q) ||
        n.description.toLowerCase().includes(q);
      return matchesCourse && matchesQuery;
    });
  }, [notes, search, courseFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const paginated = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const openCreateModal = () => {
    setEditingNote(null);
    reset({
      courseId: courses[0]?.id ?? '',
      title: '',
      description: '',
      pdfUrl: '',
      status: 'enabled',
    });
    setFormOpen(true);
  };

  const openEditModal = (note: CourseNote) => {
    setEditingNote(note);
    reset({
      courseId: note.courseId,
      title: note.title,
      description: note.description,
      pdfUrl: note.pdfUrl,
      status: note.status,
    });
    setFormOpen(true);
  };

  const onSubmit = async (values: NoteFormValues) => {
    try {
      const normalizedUrl = normalizeOnlinePdfUrl(values.pdfUrl);
      const fileName = extractPdfFileName(
        normalizedUrl,
        editingNote?.fileName || 'course_note.pdf'
      );

      if (editingNote) {
        await repositories.notes.updateNote(editingNote.id, {
          courseId: values.courseId,
          title: values.title,
          description: values.description,
          status: values.status,
          pdfUrl: normalizedUrl,
          fileName,
        });
        toast.success('Course note updated');
      } else {
        await repositories.notes.createNote({
          courseId: values.courseId,
          title: values.title,
          description: values.description,
          status: values.status,
          pdfUrl: normalizedUrl,
          storagePath: `external/${values.courseId}`,
          fileName,
        });
        toast.success('Course PDF note added');
      }

      setFormOpen(false);
      await loadData();
    } catch (err) {
      toast.error(getFriendlyErrorMessage(err, 'Unable to save note.'));
    }
  };

  const handleToggleStatus = async (note: CourseNote) => {
    const nextStatus = note.status === 'enabled' ? 'disabled' : 'enabled';
    try {
      await repositories.notes.updateNote(note.id, { status: nextStatus });
      toast.success(`Note ${nextStatus}`);
      await loadData();
    } catch (err) {
      toast.error(getFriendlyErrorMessage(err, 'Status update failed.'));
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleteLoading(true);
    try {
      await repositories.notes.deleteNote(deleteTarget.id);
      toast.success('Course note deleted');
      setDeleteTarget(null);
      await loadData();
    } catch (err) {
      toast.error(getFriendlyErrorMessage(err, 'Delete failed.'));
    } finally {
      setDeleteLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Course Notes / PDF Management
          </h1>
          <p className="text-sm text-muted-foreground">
            Manage course study PDFs separately from video folders. Students can view notes only for courses assigned to them.
          </p>
        </div>
        <Button onClick={openCreateModal}>
          <Plus className="h-4 w-4" />
          Add PDF Note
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
              placeholder="Search notes by title or filename…"
              className="pl-9"
            />
          </div>
          <div className="w-full sm:w-64">
            <Select
              value={courseFilter}
              onValueChange={(v) => {
                setCourseFilter(v);
                setPage(1);
              }}
            >
              <SelectTrigger>
                <SelectValue placeholder="Filter by course" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Courses</SelectItem>
                {courses.map((c) => (
                  <SelectItem key={c.id} value={c.id}>
                    {c.title}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {isLoading ? (
        <TableSkeleton rows={5} />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={FileText}
          title="No PDF notes found"
          description="Add PDF notes and associate them with a course."
          action={
            <Button onClick={openCreateModal}>
              <Plus className="h-4 w-4" />
              Add First PDF Note
            </Button>
          }
        />
      ) : (
        <Card className="overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Note Title</TableHead>
                <TableHead>Course</TableHead>
                <TableHead>PDF File</TableHead>
                <TableHead>Added On</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {paginated.map((note) => (
                <TableRow key={note.id}>
                  <TableCell>
                    <p className="font-semibold text-slate-900">{note.title}</p>
                    <p className="line-clamp-1 max-w-sm text-xs text-muted-foreground">
                      {note.description}
                    </p>
                  </TableCell>
                  <TableCell>
                    <Badge variant="secondary">
                      {courseMap.get(note.courseId) || note.courseId}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-xs">
                    <p className="font-medium text-slate-800">{note.fileName}</p>
                    <p className="text-muted-foreground">
                      {formatFileSize(note.fileSizeBytes)}
                    </p>
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground">
                    {formatDate(note.createdAt)}
                  </TableCell>
                  <TableCell>
                    <button
                      type="button"
                      onClick={() => handleToggleStatus(note)}
                      className="cursor-pointer"
                    >
                      <StatusBadge status={note.status} />
                    </button>
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="inline-flex items-center gap-1">
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => openEditModal(note)}
                        title="Edit or replace PDF"
                      >
                        <Edit3 className="h-4 w-4" />
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => setDeleteTarget(note)}
                        title="Delete note"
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

      {/* Add / Edit Modal */}
      <Dialog open={formOpen} onOpenChange={setFormOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>
              {editingNote ? 'Edit Course Note' : 'Add Course PDF Note'}
            </DialogTitle>
            <DialogDescription>
              {editingNote
                ? 'Update metadata or replace the hosted online PDF URL.'
                : 'Link an online PDF study guide to a specific course.'}
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="space-y-1.5">
              <Label>Course</Label>
              <Select
                value={watch('courseId')}
                onValueChange={(v) => setValue('courseId', v)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select course" />
                </SelectTrigger>
                <SelectContent>
                  {courses.map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.title}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {errors.courseId ? (
                <p className="text-xs text-destructive">{errors.courseId.message}</p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="note-title">Note Title</Label>
              <Input id="note-title" {...register('title')} />
              {errors.title ? (
                <p className="text-xs text-destructive">{errors.title.message}</p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="note-desc">Description</Label>
              <Textarea id="note-desc" rows={3} {...register('description')} />
              {errors.description ? (
                <p className="text-xs text-destructive">{errors.description.message}</p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="note-url">Online PDF URL</Label>
              <Input
                id="note-url"
                placeholder="https://example.com/notes/schematic.pdf or Google Drive link"
                {...register('pdfUrl')}
              />
              <p className="text-xs text-muted-foreground">
                Paste a direct public PDF URL (or Google Drive share link). Students view it inside the app without downloading.
              </p>
              {errors.pdfUrl ? (
                <p className="text-xs text-destructive">{errors.pdfUrl.message}</p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <Label>Status</Label>
              <Select
                value={watch('status')}
                onValueChange={(v: 'enabled' | 'disabled') => setValue('status', v)}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="enabled">Enabled</SelectItem>
                  <SelectItem value="disabled">Disabled</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setFormOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? 'Uploading…' : editingNote ? 'Save Changes' : 'Upload Note'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title="Delete Course Note?"
        description={`Are you sure you want to delete "${deleteTarget?.title}"? Students will no longer see this PDF in the course.`}
        confirmLabel="Delete Note"
        isLoading={deleteLoading}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
