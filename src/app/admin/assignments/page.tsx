'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Layers,
  Plus,
  Search,
  Trash2,
  Users,
} from 'lucide-react';
import { toast } from 'sonner';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { EmptyState } from '@/components/common/EmptyState';
import { TableSkeleton } from '@/components/common/LoadingSkeleton';
import { PaginationControls } from '@/components/common/PaginationControls';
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useAdminAuth } from '@/features/auth/AuthContext';
import { formatDate } from '@/lib/utils';
import { repositories } from '@/services/repositories';
import type { Course, CourseAssignment, Student } from '@/types';

import { getFriendlyErrorMessage } from '@/lib/errors';
const PAGE_SIZE = 10;

export default function AdminAssignmentsPage() {
  const { admin } = useAdminAuth();
  const [assignments, setAssignments] = useState<CourseAssignment[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Assign form state
  const [selectedStudentId, setSelectedStudentId] = useState('');
  const [selectedCourseIds, setSelectedCourseIds] = useState<string[]>([]);
  const [assignBusy, setAssignBusy] = useState(false);

  // Table filter state
  const [search, setSearch] = useState('');
  const [courseFilter, setCourseFilter] = useState('all');
  const [page, setPage] = useState(1);

  const [removeTarget, setRemoveTarget] = useState<CourseAssignment | null>(null);
  const [removeBusy, setRemoveBusy] = useState(false);

  const loadData = async () => {
    setIsLoading(true);
    try {
      const [assignList, stuList, courseList] = await Promise.all([
        repositories.assignments.getAllAssignments(),
        repositories.students.getAllStudents(),
        repositories.courses.getAllCourses(),
      ]);
      setAssignments(assignList);
      setStudents(stuList);
      setCourses(courseList);
      setSelectedStudentId((prev) => prev || (stuList[0]?.id ?? ''));
    } catch (err) {
      toast.error(getFriendlyErrorMessage(err, 'Failed to load assignments.'));
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    Promise.all([
      repositories.assignments.getAllAssignments(),
      repositories.students.getAllStudents(),
      repositories.courses.getAllCourses(),
    ])
      .then(([assignList, stuList, courseList]) => {
        if (!active) return;
        setAssignments(assignList);
        setStudents(stuList);
        setCourses(courseList);
        setSelectedStudentId((prev) => prev || (stuList[0]?.id ?? ''));
      })
      .catch((err) => {
        toast.error(getFriendlyErrorMessage(err, 'Failed to load assignments.'));
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const studentMap = useMemo(
    () => new Map(students.map((s) => [s.id, s])),
    [students]
  );
  const courseMap = useMemo(
    () => new Map(courses.map((c) => [c.id, c])),
    [courses]
  );

  const existingStudentCourseIds = useMemo(() => {
    return new Set(
      assignments
        .filter((a) => a.studentId === selectedStudentId && a.status === 'active')
        .map((a) => a.courseId)
    );
  }, [assignments, selectedStudentId]);

  const toggleCourseSelect = (courseId: string) => {
    if (existingStudentCourseIds.has(courseId)) return;
    setSelectedCourseIds((prev) =>
      prev.includes(courseId)
        ? prev.filter((id) => id !== courseId)
        : [...prev, courseId]
    );
  };

  const handleAssignSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStudentId || selectedCourseIds.length === 0) {
      toast.error('Please select a student and at least one unassigned course.');
      return;
    }
    setAssignBusy(true);
    try {
      await repositories.assignments.assignCourses(
        selectedStudentId,
        selectedCourseIds,
        admin?.email || 'admin'
      );
      toast.success(
        `Assigned ${selectedCourseIds.length} course(s) successfully`
      );
      setSelectedCourseIds([]);
      await loadData();
    } catch (err) {
      toast.error(getFriendlyErrorMessage(err, 'Assignment failed.'));
    } finally {
      setAssignBusy(false);
    }
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return assignments.filter((a) => {
      const stu = studentMap.get(a.studentId);
      const course = courseMap.get(a.courseId);
      const matchesCourse = courseFilter === 'all' || a.courseId === courseFilter;
      const matchesQuery =
        !q ||
        stu?.fullName.toLowerCase().includes(q) ||
        stu?.mobileNumber.toLowerCase().includes(q) ||
        course?.title.toLowerCase().includes(q);
      return matchesCourse && matchesQuery;
    });
  }, [assignments, studentMap, courseMap, search, courseFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const paginated = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const handleConfirmRemove = async () => {
    if (!removeTarget) return;
    setRemoveBusy(true);
    try {
      await repositories.assignments.removeAssignment(
        removeTarget.studentId,
        removeTarget.courseId
      );
      toast.success('Course assignment removed');
      setRemoveTarget(null);
      await loadData();
    } catch (err) {
      toast.error(getFriendlyErrorMessage(err, 'Remove failed.'));
    } finally {
      setRemoveBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Course Assignment Management
        </h1>
        <p className="text-sm text-muted-foreground">
          Assign one or multiple courses to students without duplicates and track course enrollment rosters.
        </p>
      </div>

      <Tabs defaultValue="assign" className="space-y-6">
        <TabsList>
          <TabsTrigger value="assign">Assign Courses</TabsTrigger>
          <TabsTrigger value="list">All Assignments ({assignments.length})</TabsTrigger>
          <TabsTrigger value="by-course">Enrollments by Course</TabsTrigger>
        </TabsList>

        {/* Assign Tab */}
        <TabsContent value="assign">
          <Card>
            <CardHeader>
              <CardTitle>Assign Courses to a Student</CardTitle>
              <CardDescription>
                Lesson 1 unlocks immediately upon assignment. Already-assigned courses are marked to prevent duplicate enrollments.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleAssignSubmit} className="space-y-6">
                <div className="max-w-md space-y-2">
                  <Label>Select Student</Label>
                  <Select
                    value={selectedStudentId}
                    onValueChange={(v) => {
                      setSelectedStudentId(v);
                      setSelectedCourseIds([]);
                    }}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Choose a student" />
                    </SelectTrigger>
                    <SelectContent>
                      {students.map((s) => (
                        <SelectItem key={s.id} value={s.id}>
                          {s.fullName} ({s.mobileNumber})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label>Select Courses to Assign</Label>
                  <div className="grid gap-3 sm:grid-cols-2">
                    {courses.map((course) => {
                      const alreadyAssigned = existingStudentCourseIds.has(course.id);
                      const checked =
                        alreadyAssigned || selectedCourseIds.includes(course.id);
                      return (
                        <label
                          key={course.id}
                          className={`flex items-start gap-3 rounded-xl border p-4 transition-colors ${
                            alreadyAssigned
                              ? 'border-emerald-200 bg-emerald-50/40 opacity-80'
                              : checked
                                ? 'border-primary bg-blue-50/40 cursor-pointer'
                                : 'border-border bg-white hover:bg-slate-50 cursor-pointer'
                          }`}
                        >
                          <Checkbox
                            checked={checked}
                            disabled={alreadyAssigned}
                            onCheckedChange={() => toggleCourseSelect(course.id)}
                            className="mt-0.5"
                          />
                          <div className="min-w-0 flex-1 space-y-1">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-sm font-semibold text-slate-900">
                                {course.title}
                              </span>
                              {alreadyAssigned ? (
                                <Badge variant="success">Assigned</Badge>
                              ) : (
                                <StatusBadge status={course.status} />
                              )}
                            </div>
                            <p className="text-xs text-muted-foreground">
                              {course.lessonCount} Lessons • {course.level}
                            </p>
                          </div>
                        </label>
                      );
                    })}
                  </div>
                </div>

                <Button type="submit" disabled={assignBusy || selectedCourseIds.length === 0}>
                  <Plus className="h-4 w-4" />
                  {assignBusy
                    ? 'Assigning Courses…'
                    : `Assign ${selectedCourseIds.length || ''} Selected Course(s)`}
                </Button>
              </form>
            </CardContent>
          </Card>
        </TabsContent>

        {/* All Assignments Table Tab */}
        <TabsContent value="list" className="space-y-4">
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
                  placeholder="Search by student name, mobile, or course title…"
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
              icon={Layers}
              title="No assignments found"
              description="Assign a course to a student to start tracking progress."
            />
          ) : (
            <Card className="overflow-hidden">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Student</TableHead>
                    <TableHead>Assigned Course</TableHead>
                    <TableHead>Sequential Progress</TableHead>
                    <TableHead>Assigned Date</TableHead>
                    <TableHead className="text-right">Action</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {paginated.map((item) => {
                    const stu = studentMap.get(item.studentId);
                    const course = courseMap.get(item.courseId);
                    return (
                      <TableRow key={item.id}>
                        <TableCell>
                          <p className="font-semibold text-slate-900">
                            {stu?.fullName || item.studentId}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {stu?.mobileNumber || '—'}
                          </p>
                        </TableCell>
                        <TableCell className="font-medium text-slate-800">
                          {course?.title || item.courseId}
                        </TableCell>
                        <TableCell className="text-xs">
                          <span className="inline-flex items-center gap-1 font-medium text-primary">
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            {item.completedLessonIds.length} completed (Unlocked up to #
                            {item.lastUnlockedOrder})
                          </span>
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground">
                          {formatDate(item.assignedAt)}
                        </TableCell>
                        <TableCell className="text-right">
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => setRemoveTarget(item)}
                            title="Remove assignment"
                          >
                            <Trash2 className="h-4 w-4 text-rose-600" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    );
                  })}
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
        </TabsContent>

        {/* Enrollments by Course Tab */}
        <TabsContent value="by-course">
          <div className="grid gap-6 md:grid-cols-2">
            {courses.map((course) => {
              const enrolled = assignments.filter(
                (a) => a.courseId === course.id && a.status === 'active'
              );
              return (
                <Card key={course.id}>
                  <CardHeader>
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <CardTitle className="text-base">{course.title}</CardTitle>
                        <CardDescription>
                          {enrolled.length} Enrolled Student(s)
                        </CardDescription>
                      </div>
                      <StatusBadge status={course.status} />
                    </div>
                  </CardHeader>
                  <CardContent>
                    {enrolled.length === 0 ? (
                      <p className="text-xs text-muted-foreground">
                        No students currently enrolled in this course.
                      </p>
                    ) : (
                      <div className="space-y-2">
                        {enrolled.map((a) => {
                          const stu = studentMap.get(a.studentId);
                          return (
                            <div
                              key={a.id}
                              className="flex items-center justify-between rounded-lg border border-border bg-slate-50 px-3 py-2 text-xs"
                            >
                              <span className="flex items-center gap-2 font-medium text-slate-900">
                                <Users className="h-3.5 w-3.5 text-primary" />
                                {stu?.fullName || a.studentId}
                              </span>
                              <span className="text-muted-foreground">
                                {a.completedLessonIds.length} lessons done
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </TabsContent>
      </Tabs>

      <ConfirmDialog
        open={Boolean(removeTarget)}
        onOpenChange={(open) => !open && setRemoveTarget(null)}
        title="Remove Course Assignment?"
        description="This student will lose access to this course's lessons and PDF notes in the student app."
        confirmLabel="Remove Assignment"
        isLoading={removeBusy}
        onConfirm={handleConfirmRemove}
      />
    </div>
  );
}
