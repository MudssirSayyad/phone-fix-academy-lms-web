'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  ChevronDown,
  ChevronRight,
  Edit3,
  ExternalLink,
  FileText,
  Folder,
  FolderPlus,
  Info,
  ListVideo,
  Lock,
  Plus,
  Trash2,
  Youtube,
} from 'lucide-react';
import { toast } from 'sonner';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { EmptyState } from '@/components/common/EmptyState';
import { TableSkeleton } from '@/components/common/LoadingSkeleton';
import { StatusBadge } from '@/components/common/StatusBadge';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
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
  extractYouTubeId,
  formatDate,
  formatFileSize,
  isValidHttpUrl,
  normalizeOnlinePdfUrl,
} from '@/lib/utils';
import { repositories } from '@/services/repositories';
import type { Course, CourseFolder, CourseNote, Lesson } from '@/types';

const folderSchema = z.object({
  title: z.string().trim().min(2, 'Folder title is required'),
  description: z.string().trim().min(4, 'Description is required'),
});

const lessonSchema = z.object({
  folderId: z.string().min(1, 'Please select a topic folder'),
  title: z.string().trim().min(2, 'Video title is required'),
  description: z.string().trim().min(5, 'Description is required'),
  youtubeUrl: z
    .string()
    .trim()
    .refine((val) => Boolean(extractYouTubeId(val)), 'Please enter a valid YouTube video URL'),
  durationMinutes: z.coerce.number().min(1, 'Duration must be at least 1 minute').max(600),
  status: z.enum(['enabled', 'disabled']),
});

const noteSchema = z.object({
  title: z.string().trim().min(2, 'Note title is required'),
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

type FolderFormValues = z.infer<typeof folderSchema>;
type LessonFormValues = z.infer<typeof lessonSchema>;
type NoteFormValues = z.infer<typeof noteSchema>;

export default function CourseFoldersAndLessonsPage() {
  const params = useParams<{ id: string }>();
  const courseId = params?.id;
  const [course, setCourse] = useState<Course | null>(null);
  const [folders, setFolders] = useState<CourseFolder[]>([]);
  const [lessons, setLessons] = useState<Lesson[]>([]);
  const [notes, setNotes] = useState<CourseNote[]>([]);
  const [expandedFolderIds, setExpandedFolderIds] = useState<Record<string, boolean>>({});
  const [notesExpanded, setNotesExpanded] = useState(true);
  const [isLoading, setIsLoading] = useState(true);

  const [folderDialogOpen, setFolderDialogOpen] = useState(false);
  const [editingFolder, setEditingFolder] = useState<CourseFolder | null>(null);
  const [deleteFolderTarget, setDeleteFolderTarget] = useState<CourseFolder | null>(null);
  const [deleteFolderLoading, setDeleteFolderLoading] = useState(false);

  const [lessonDialogOpen, setLessonDialogOpen] = useState(false);
  const [editingLesson, setEditingLesson] = useState<Lesson | null>(null);
  const [deleteLessonTarget, setDeleteLessonTarget] = useState<Lesson | null>(null);
  const [deleteLessonLoading, setDeleteLessonLoading] = useState(false);

  const [noteDialogOpen, setNoteDialogOpen] = useState(false);
  const [editingNote, setEditingNote] = useState<CourseNote | null>(null);
  const [deleteNoteTarget, setDeleteNoteTarget] = useState<CourseNote | null>(null);
  const [deleteNoteLoading, setDeleteNoteLoading] = useState(false);

  const folderForm = useForm<FolderFormValues>({
    resolver: zodResolver(folderSchema),
    defaultValues: { title: '', description: '' },
  });

  const lessonForm = useForm<LessonFormValues>({
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    resolver: zodResolver(lessonSchema) as any,
    defaultValues: {
      folderId: '',
      title: '',
      description: '',
      youtubeUrl: '',
      durationMinutes: 20,
      status: 'enabled',
    },
  });

  const noteForm = useForm<NoteFormValues>({
    resolver: zodResolver(noteSchema),
    defaultValues: {
      title: '',
      description: '',
      pdfUrl: '',
      status: 'enabled',
    },
  });

  const loadData = async () => {
    if (!courseId) return;
    setIsLoading(true);
    try {
      const [c, f, l, n] = await Promise.all([
        repositories.courses.getCourseById(courseId),
        repositories.folders.getFoldersByCourse(courseId),
        repositories.lessons.getLessonsByCourse(courseId),
        repositories.notes.getNotesByCourse(courseId),
      ]);
      setCourse(c);
      setFolders(f);
      setLessons(l);
      setNotes(n);
      setExpandedFolderIds((prev) => {
        if (Object.keys(prev).length > 0 || f.length === 0) return prev;
        return { [f[0].id]: true };
      });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to load course content.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [courseId]);

  const toggleFolder = (folderId: string) => {
    setExpandedFolderIds((prev) => ({ ...prev, [folderId]: !prev[folderId] }));
  };

  // Folder handlers
  const openCreateFolder = () => {
    setEditingFolder(null);
    folderForm.reset({ title: '', description: '' });
    setFolderDialogOpen(true);
  };

  const openEditFolder = (folder: CourseFolder) => {
    setEditingFolder(folder);
    folderForm.reset({ title: folder.title, description: folder.description });
    setFolderDialogOpen(true);
  };

  const submitFolder = async (values: FolderFormValues) => {
    if (!courseId) return;
    try {
      if (editingFolder) {
        await repositories.folders.updateFolder(editingFolder.id, values);
        toast.success('Topic folder updated');
      } else {
        const created = await repositories.folders.createFolder({ courseId, ...values });
        setExpandedFolderIds((prev) => ({ ...prev, [created.id]: true }));
        toast.success('Topic folder created');
      }
      setFolderDialogOpen(false);
      await loadData();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to save folder.');
    }
  };

  const moveFolder = async (index: number, direction: 'up' | 'down') => {
    if (!courseId) return;
    const swapIndex = direction === 'up' ? index - 1 : index + 1;
    if (swapIndex < 0 || swapIndex >= folders.length) return;
    const reordered = [...folders];
    const [moved] = reordered.splice(index, 1);
    reordered.splice(swapIndex, 0, moved);
    try {
      const updated = await repositories.folders.reorderFolders(
        courseId,
        reordered.map((f) => f.id)
      );
      setFolders(updated);
      toast.success('Folder order updated');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to reorder folders.');
    }
  };

  const confirmDeleteFolder = async () => {
    if (!deleteFolderTarget) return;
    setDeleteFolderLoading(true);
    try {
      await repositories.folders.deleteFolder(deleteFolderTarget.id);
      toast.success('Folder and its videos removed');
      setDeleteFolderTarget(null);
      await loadData();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to delete folder.');
    } finally {
      setDeleteFolderLoading(false);
    }
  };

  // Lesson handlers
  const openCreateLesson = (folderId?: string) => {
    setEditingLesson(null);
    const defaultFolder = folderId || folders[0]?.id || '';
    lessonForm.reset({
      folderId: defaultFolder,
      title: '',
      description: '',
      youtubeUrl: '',
      durationMinutes: 25,
      status: 'enabled',
    });
    setLessonDialogOpen(true);
  };

  const openEditLesson = (lesson: Lesson) => {
    setEditingLesson(lesson);
    lessonForm.reset({
      folderId: lesson.folderId,
      title: lesson.title,
      description: lesson.description,
      youtubeUrl: lesson.youtubeUrl,
      durationMinutes: lesson.durationMinutes,
      status: lesson.status,
    });
    setLessonDialogOpen(true);
  };

  const submitLesson = async (values: LessonFormValues) => {
    if (!courseId) return;
    try {
      if (editingLesson) {
        await repositories.lessons.updateLesson(editingLesson.id, values);
        toast.success('Video lesson updated');
      } else {
        await repositories.lessons.createLesson({ courseId, ...values });
        setExpandedFolderIds((prev) => ({ ...prev, [values.folderId]: true }));
        toast.success('Video added to topic folder');
      }
      setLessonDialogOpen(false);
      await loadData();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to save video.');
    }
  };

  const moveLessonInFolder = async (
    folderLessons: Lesson[],
    index: number,
    direction: 'up' | 'down'
  ) => {
    if (!courseId) return;
    const swapIndex = direction === 'up' ? index - 1 : index + 1;
    if (swapIndex < 0 || swapIndex >= folderLessons.length) return;
    const reordered = [...folderLessons];
    const [moved] = reordered.splice(index, 1);
    reordered.splice(swapIndex, 0, moved);
    const folderId = reordered[0]?.folderId;
    try {
      await repositories.lessons.reorderLessons(
        courseId,
        reordered.map((l) => l.id),
        folderId
      );
      await loadData();
      toast.success('Video order updated within folder');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Reorder failed.');
    }
  };

  const toggleLessonStatus = async (lesson: Lesson) => {
    const nextStatus = lesson.status === 'enabled' ? 'disabled' : 'enabled';
    try {
      await repositories.lessons.updateLesson(lesson.id, { status: nextStatus });
      toast.success(`Video ${nextStatus}`);
      await loadData();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Status update failed.');
    }
  };

  const confirmDeleteLesson = async () => {
    if (!deleteLessonTarget) return;
    setDeleteLessonLoading(true);
    try {
      await repositories.lessons.deleteLesson(deleteLessonTarget.id);
      toast.success('Video removed');
      setDeleteLessonTarget(null);
      await loadData();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Delete failed.');
    } finally {
      setDeleteLessonLoading(false);
    }
  };

  // Direct Course Note handlers (auto-locked to current courseId)
  const openCreateNote = () => {
    setEditingNote(null);
    noteForm.reset({
      title: '',
      description: '',
      pdfUrl: '',
      status: 'enabled',
    });
    setNoteDialogOpen(true);
  };

  const openEditNote = (note: CourseNote) => {
    setEditingNote(note);
    noteForm.reset({
      title: note.title,
      description: note.description,
      pdfUrl: note.pdfUrl,
      status: note.status,
    });
    setNoteDialogOpen(true);
  };

  const submitNote = async (values: NoteFormValues) => {
    if (!courseId) return;
    try {
      const normalizedUrl = normalizeOnlinePdfUrl(values.pdfUrl);
      const fileName = extractPdfFileName(
        normalizedUrl,
        editingNote?.fileName || 'course_note.pdf'
      );

      if (editingNote) {
        await repositories.notes.updateNote(editingNote.id, {
          courseId,
          title: values.title,
          description: values.description,
          status: values.status,
          pdfUrl: normalizedUrl,
          fileName,
        });
        toast.success('Course PDF note updated');
      } else {
        await repositories.notes.createNote({
          courseId,
          title: values.title,
          description: values.description,
          status: values.status,
          pdfUrl: normalizedUrl,
          storagePath: `external/${courseId}`,
          fileName,
        });
        toast.success('PDF note added to course');
      }

      setNoteDialogOpen(false);
      setNotesExpanded(true);
      await loadData();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to save course note.');
    }
  };

  const toggleNoteStatus = async (note: CourseNote) => {
    const nextStatus = note.status === 'enabled' ? 'disabled' : 'enabled';
    try {
      await repositories.notes.updateNote(note.id, { status: nextStatus });
      toast.success(`Note ${nextStatus}`);
      await loadData();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Status update failed.');
    }
  };

  const confirmDeleteNote = async () => {
    if (!deleteNoteTarget) return;
    setDeleteNoteLoading(true);
    try {
      await repositories.notes.deleteNote(deleteNoteTarget.id);
      toast.success('Course PDF note removed');
      setDeleteNoteTarget(null);
      await loadData();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Delete failed.');
    } finally {
      setDeleteNoteLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div className="space-y-1">
          <Button variant="ghost" size="sm" asChild className="-ml-2">
            <Link href="/admin/courses">
              <ArrowLeft className="h-4 w-4" />
              Back to Courses
            </Link>
          </Button>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            {course ? `${course.title} — Folders & Videos` : 'Course Folders & Videos'}
          </h1>
          <p className="text-sm text-muted-foreground">
            Organize Unlisted YouTube videos inside topic folders matching the Phone Fix Academy Android app. PDFs live separately under Course Notes.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={openCreateNote}>
            <FileText className="h-4 w-4" />
            Add Note
          </Button>
          <Button variant="outline" onClick={openCreateFolder}>
            <FolderPlus className="h-4 w-4" />
            New Folder
          </Button>
          <Button onClick={() => openCreateLesson()} disabled={folders.length === 0}>
            <Plus className="h-4 w-4" />
            Add Video
          </Button>
        </div>
      </div>

      {/* Independent Folder Unlocking Guidance */}
      <div className="flex items-start gap-3 rounded-xl border border-blue-200 bg-blue-50/70 p-4 text-xs text-slate-800">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
        <div className="space-y-1">
          <p className="font-semibold text-slate-900">
            Independent Topic Folders &amp; Separate Course Notes
          </p>
          <p>
            In the mobile student app, Video #1 of every topic folder starts unlocked, and subsequent videos inside that same folder unlock sequentially upon completion. Course PDF notes stay separate from video folders under <strong>Course Notes (PDF)</strong>.
          </p>
        </div>
      </div>

      {isLoading ? (
        <TableSkeleton rows={5} />
      ) : folders.length === 0 ? (
        <EmptyState
          icon={Folder}
          title="No topic folders yet"
          description="Create your first topic folder (e.g. Lab Setup & Cold Testing) to start adding videos."
          action={
            <Button onClick={openCreateFolder}>
              <FolderPlus className="h-4 w-4" />
              Create First Folder
            </Button>
          }
        />
      ) : (
        <div className="space-y-4">
          {folders.map((folder, folderIdx) => {
            const folderLessons = lessons
              .filter((l) => l.folderId === folder.id)
              .sort((a, b) => a.sequenceOrder - b.sequenceOrder);
            const isOpen = Boolean(expandedFolderIds[folder.id]);

            return (
              <Card key={folder.id} className="overflow-hidden">
                <CardHeader className="border-b border-border bg-slate-50/80 py-3.5">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <button
                      type="button"
                      onClick={() => toggleFolder(folder.id)}
                      className="flex flex-1 items-start gap-3 text-left cursor-pointer"
                    >
                      <span className="mt-0.5 rounded-lg bg-blue-100 p-2 text-primary">
                        {isOpen ? (
                          <ChevronDown className="h-4 w-4" />
                        ) : (
                          <ChevronRight className="h-4 w-4" />
                        )}
                      </span>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h2 className="text-base font-bold text-slate-900">
                            {folder.title}
                          </h2>
                          <Badge variant="secondary" className="text-[11px]">
                            {folderLessons.length}{' '}
                            {folderLessons.length === 1 ? 'Video' : 'Videos'}
                          </Badge>
                        </div>
                        <p className="mt-0.5 text-xs text-muted-foreground">
                          {folder.description}
                        </p>
                      </div>
                    </button>

                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        disabled={folderIdx === 0}
                        onClick={() => moveFolder(folderIdx, 'up')}
                        className="rounded p-1.5 text-slate-500 hover:bg-slate-200 disabled:opacity-30 cursor-pointer"
                        title="Move folder up"
                      >
                        <ArrowUp className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={folderIdx === folders.length - 1}
                        onClick={() => moveFolder(folderIdx, 'down')}
                        className="rounded p-1.5 text-slate-500 hover:bg-slate-200 disabled:opacity-30 cursor-pointer"
                        title="Move folder down"
                      >
                        <ArrowDown className="h-3.5 w-3.5" />
                      </button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => openCreateLesson(folder.id)}
                      >
                        <Plus className="h-3.5 w-3.5" />
                        Add Video
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => openEditFolder(folder)}
                        title="Edit folder"
                      >
                        <Edit3 className="h-4 w-4" />
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => setDeleteFolderTarget(folder)}
                        title="Delete folder"
                      >
                        <Trash2 className="h-4 w-4 text-rose-600" />
                      </Button>
                    </div>
                  </div>
                </CardHeader>

                {isOpen ? (
                  <CardContent className="p-0">
                    {folderLessons.length === 0 ? (
                      <div className="flex flex-col items-center justify-center gap-2 px-6 py-8 text-center">
                        <ListVideo className="h-8 w-8 text-slate-300" />
                        <p className="text-sm font-medium text-slate-700">
                          No videos in this folder yet
                        </p>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => openCreateLesson(folder.id)}
                        >
                          <Plus className="h-3.5 w-3.5" />
                          Add Video to {folder.title}
                        </Button>
                      </div>
                    ) : (
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead className="w-24">Order</TableHead>
                            <TableHead>Video Title</TableHead>
                            <TableHead>Duration</TableHead>
                            <TableHead>Unlisted Link</TableHead>
                            <TableHead>Status</TableHead>
                            <TableHead className="text-right">Actions</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {folderLessons.map((lesson, idx) => (
                            <TableRow key={lesson.id}>
                              <TableCell>
                                <div className="flex items-center gap-1.5">
                                  <Badge variant="info" className="font-mono">
                                    #{lesson.sequenceOrder}
                                  </Badge>
                                  <div className="flex flex-col">
                                    <button
                                      type="button"
                                      disabled={idx === 0}
                                      onClick={() =>
                                        moveLessonInFolder(folderLessons, idx, 'up')
                                      }
                                      className="rounded p-0.5 text-slate-500 hover:bg-slate-200 disabled:opacity-30 cursor-pointer"
                                      title="Move up"
                                    >
                                      <ArrowUp className="h-3.5 w-3.5" />
                                    </button>
                                    <button
                                      type="button"
                                      disabled={idx === folderLessons.length - 1}
                                      onClick={() =>
                                        moveLessonInFolder(folderLessons, idx, 'down')
                                      }
                                      className="rounded p-0.5 text-slate-500 hover:bg-slate-200 disabled:opacity-30 cursor-pointer"
                                      title="Move down"
                                    >
                                      <ArrowDown className="h-3.5 w-3.5" />
                                    </button>
                                  </div>
                                </div>
                              </TableCell>
                              <TableCell>
                                <p className="font-semibold text-slate-900">
                                  {lesson.title}
                                </p>
                                <p className="line-clamp-1 max-w-md text-xs text-muted-foreground">
                                  {lesson.description}
                                </p>
                              </TableCell>
                              <TableCell className="text-xs font-medium text-slate-700">
                                {lesson.durationMinutes} min
                              </TableCell>
                              <TableCell>
                                <a
                                  href={lesson.youtubeUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1.5 text-xs font-medium text-red-600 hover:underline"
                                >
                                  <Youtube className="h-4 w-4" />
                                  Preview Link
                                </a>
                              </TableCell>
                              <TableCell>
                                <button
                                  type="button"
                                  onClick={() => toggleLessonStatus(lesson)}
                                  className="cursor-pointer"
                                >
                                  <StatusBadge status={lesson.status} />
                                </button>
                              </TableCell>
                              <TableCell className="text-right">
                                <div className="inline-flex items-center gap-1">
                                  <Button
                                    size="sm"
                                    variant="ghost"
                                    onClick={() => openEditLesson(lesson)}
                                    title="Edit video"
                                  >
                                    <Edit3 className="h-4 w-4" />
                                  </Button>
                                  <Button
                                    size="sm"
                                    variant="ghost"
                                    onClick={() => setDeleteLessonTarget(lesson)}
                                    title="Delete video"
                                  >
                                    <Trash2 className="h-4 w-4 text-rose-600" />
                                  </Button>
                                </div>
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    )}
                  </CardContent>
                ) : null}
              </Card>
            );
          })}

          {/* Course PDF Notes Section (Displayed like Topic Folders, Separate from Videos) */}
          <Card className="overflow-hidden border-rose-200/80">
            <CardHeader className="border-b border-border bg-rose-50/50 py-3.5">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <button
                  type="button"
                  onClick={() => setNotesExpanded((prev) => !prev)}
                  className="flex flex-1 items-start gap-3 text-left cursor-pointer"
                >
                  <span className="mt-0.5 rounded-lg bg-rose-100 p-2 text-rose-700">
                    {notesExpanded ? (
                      <ChevronDown className="h-4 w-4" />
                    ) : (
                      <ChevronRight className="h-4 w-4" />
                    )}
                  </span>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-base font-bold text-slate-900">
                        Course PDF Notes
                      </h2>
                      <Badge variant="secondary" className="text-[11px]">
                        {notes.length} {notes.length === 1 ? 'PDF' : 'PDFs'}
                      </Badge>
                    </div>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      Study guides and reference sheets for this course (displayed separately from video folders in the Notes section).
                    </p>
                  </div>
                </button>

                <div className="flex flex-wrap items-center gap-1.5">
                  <Button size="sm" variant="outline" onClick={openCreateNote}>
                    <Plus className="h-3.5 w-3.5" />
                    Add Note
                  </Button>
                </div>
              </div>
            </CardHeader>

            {notesExpanded ? (
              <CardContent className="p-0">
                {notes.length === 0 ? (
                  <div className="flex flex-col items-center justify-center gap-2 px-6 py-8 text-center">
                    <FileText className="h-8 w-8 text-slate-300" />
                    <p className="text-sm font-medium text-slate-700">
                      No PDF notes added for this course yet
                    </p>
                    <Button size="sm" variant="outline" onClick={openCreateNote}>
                      <Plus className="h-3.5 w-3.5" />
                      Add First Course Note
                    </Button>
                  </div>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Note Title</TableHead>
                        <TableHead>PDF File</TableHead>
                        <TableHead>Added On</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead className="text-right">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {notes.map((note) => (
                        <TableRow key={note.id}>
                          <TableCell>
                            <p className="font-semibold text-slate-900">{note.title}</p>
                            <p className="line-clamp-1 max-w-md text-xs text-muted-foreground">
                              {note.description}
                            </p>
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
                              onClick={() => toggleNoteStatus(note)}
                              className="cursor-pointer"
                            >
                              <StatusBadge status={note.status} />
                            </button>
                          </TableCell>
                          <TableCell className="text-right">
                            <div className="inline-flex items-center gap-1">
                              <a
                                href={note.pdfUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-primary hover:bg-blue-50"
                              >
                                <ExternalLink className="h-3.5 w-3.5" />
                                Open
                              </a>
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => openEditNote(note)}
                                title="Edit note"
                              >
                                <Edit3 className="h-4 w-4" />
                              </Button>
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => setDeleteNoteTarget(note)}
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
                )}
              </CardContent>
            ) : null}
          </Card>
        </div>
      )}

      {/* Create / Edit Folder Dialog */}
      <Dialog open={folderDialogOpen} onOpenChange={setFolderDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>
              {editingFolder ? 'Edit Topic Folder' : 'New Topic Folder'}
            </DialogTitle>
            <DialogDescription>
              Topic folders group related videos (e.g. Lab Setup &amp; Cold Testing). Avoid numbering prefixes so titles match the mobile app cleanly.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={folderForm.handleSubmit(submitFolder)} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="folder-title">Folder Title</Label>
              <Input
                id="folder-title"
                placeholder="e.g. Lab Setup & Cold Testing"
                {...folderForm.register('title')}
              />
              {folderForm.formState.errors.title ? (
                <p className="text-xs text-destructive">
                  {folderForm.formState.errors.title.message}
                </p>
              ) : null}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="folder-desc">Description</Label>
              <Textarea
                id="folder-desc"
                rows={3}
                placeholder="Short summary of topics covered in this folder"
                {...folderForm.register('description')}
              />
              {folderForm.formState.errors.description ? (
                <p className="text-xs text-destructive">
                  {folderForm.formState.errors.description.message}
                </p>
              ) : null}
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setFolderDialogOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={folderForm.formState.isSubmitting}>
                {folderForm.formState.isSubmitting
                  ? 'Saving…'
                  : editingFolder
                    ? 'Save Folder'
                    : 'Create Folder'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Create / Edit Lesson Dialog */}
      <Dialog open={lessonDialogOpen} onOpenChange={setLessonDialogOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>
              {editingLesson ? 'Edit Video Lesson' : 'Add Video to Folder'}
            </DialogTitle>
            <DialogDescription>
              Attach an Unlisted YouTube video link to a specific topic folder.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={lessonForm.handleSubmit(submitLesson)} className="space-y-4">
            <div className="space-y-1.5">
              <Label>Topic Folder</Label>
              <Select
                value={lessonForm.watch('folderId')}
                onValueChange={(v) => lessonForm.setValue('folderId', v)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select folder" />
                </SelectTrigger>
                <SelectContent>
                  {folders.map((f) => (
                    <SelectItem key={f.id} value={f.id}>
                      {f.title}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {lessonForm.formState.errors.folderId ? (
                <p className="text-xs text-destructive">
                  {lessonForm.formState.errors.folderId.message}
                </p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="lesson-title">Video Title</Label>
              <Input id="lesson-title" {...lessonForm.register('title')} />
              {lessonForm.formState.errors.title ? (
                <p className="text-xs text-destructive">
                  {lessonForm.formState.errors.title.message}
                </p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="lesson-yt">Unlisted YouTube Video URL</Label>
              <Input
                id="lesson-yt"
                placeholder="https://www.youtube.com/watch?v=..."
                {...lessonForm.register('youtubeUrl')}
              />
              {lessonForm.formState.errors.youtubeUrl ? (
                <p className="text-xs text-destructive">
                  {lessonForm.formState.errors.youtubeUrl.message}
                </p>
              ) : null}
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="lesson-dur">Duration (Minutes)</Label>
                <Input
                  id="lesson-dur"
                  type="number"
                  min={1}
                  {...lessonForm.register('durationMinutes')}
                />
              </div>

              <div className="space-y-1.5">
                <Label>Status</Label>
                <Select
                  value={lessonForm.watch('status')}
                  onValueChange={(v: 'enabled' | 'disabled') =>
                    lessonForm.setValue('status', v)
                  }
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
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="lesson-desc">Description</Label>
              <Textarea id="lesson-desc" rows={3} {...lessonForm.register('description')} />
              {lessonForm.formState.errors.description ? (
                <p className="text-xs text-destructive">
                  {lessonForm.formState.errors.description.message}
                </p>
              ) : null}
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setLessonDialogOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={lessonForm.formState.isSubmitting}>
                {lessonForm.formState.isSubmitting
                  ? 'Saving…'
                  : editingLesson
                    ? 'Update Video'
                    : 'Add Video'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={Boolean(deleteFolderTarget)}
        onOpenChange={(open) => !open && setDeleteFolderTarget(null)}
        title="Delete Topic Folder?"
        description={`Deleting "${deleteFolderTarget?.title}" will remove the folder and all video lessons inside it.`}
        confirmLabel="Delete Folder"
        isLoading={deleteFolderLoading}
        onConfirm={confirmDeleteFolder}
      />

      <ConfirmDialog
        open={Boolean(deleteLessonTarget)}
        onOpenChange={(open) => !open && setDeleteLessonTarget(null)}
        title="Delete Video Lesson?"
        description={`Remove "${deleteLessonTarget?.title}" from this folder?`}
        confirmLabel="Delete Video"
        isLoading={deleteLessonLoading}
        onConfirm={confirmDeleteLesson}
      />

      {/* Create / Edit Note Dialog (Course auto-selected & locked) */}
      <Dialog open={noteDialogOpen} onOpenChange={setNoteDialogOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>
              {editingNote ? 'Edit Course PDF Note' : 'Add Course PDF Note'}
            </DialogTitle>
            <DialogDescription>
              This PDF note is bound directly to this course and cannot be switched to another course.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={noteForm.handleSubmit(submitNote)} className="space-y-4">
            <div className="space-y-1.5">
              <Label>Course (Locked)</Label>
              <div className="flex items-center justify-between gap-2 rounded-lg border border-border bg-slate-100 px-3 py-2 text-sm text-slate-700">
                <span className="truncate font-medium">
                  {course?.title ?? courseId}
                </span>
                <Lock className="h-3.5 w-3.5 shrink-0 text-slate-500" />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="course-note-title">Note Title</Label>
              <Input
                id="course-note-title"
                placeholder="e.g. Multimeter Diode Values Chart"
                {...noteForm.register('title')}
              />
              {noteForm.formState.errors.title ? (
                <p className="text-xs text-destructive">
                  {noteForm.formState.errors.title.message}
                </p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="course-note-desc">Description</Label>
              <Textarea
                id="course-note-desc"
                rows={2}
                placeholder="Short summary of diagrams or reference tables in this PDF"
                {...noteForm.register('description')}
              />
              {noteForm.formState.errors.description ? (
                <p className="text-xs text-destructive">
                  {noteForm.formState.errors.description.message}
                </p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="course-note-url">Online PDF URL</Label>
              <Input
                id="course-note-url"
                placeholder="https://example.com/notes/schematic.pdf or Google Drive link"
                {...noteForm.register('pdfUrl')}
              />
              <p className="text-xs text-muted-foreground">
                Paste a direct public PDF URL (or Google Drive share link). Students view it inside the app without downloading.
              </p>
              {noteForm.formState.errors.pdfUrl ? (
                <p className="text-xs text-destructive">
                  {noteForm.formState.errors.pdfUrl.message}
                </p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <Label>Status</Label>
              <Select
                value={noteForm.watch('status')}
                onValueChange={(v: 'enabled' | 'disabled') =>
                  noteForm.setValue('status', v)
                }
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
              <Button
                type="button"
                variant="outline"
                onClick={() => setNoteDialogOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={noteForm.formState.isSubmitting}>
                {noteForm.formState.isSubmitting
                  ? 'Saving…'
                  : editingNote
                    ? 'Save Note'
                    : 'Add Note to Course'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={Boolean(deleteNoteTarget)}
        onOpenChange={(open) => !open && setDeleteNoteTarget(null)}
        title="Delete Course PDF Note?"
        description={`Are you sure you want to delete "${deleteNoteTarget?.title}" from this course?`}
        confirmLabel="Delete Note"
        isLoading={deleteNoteLoading}
        onConfirm={confirmDeleteNote}
      />
    </div>
  );
}
