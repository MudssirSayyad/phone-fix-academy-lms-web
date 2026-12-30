'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Cpu,
  FileText,
  Layers,
  MessageSquare,
  Smartphone,
  Sparkles,
  UserCheck,
  UserX,
  Users,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { CardsSkeleton } from '@/components/common/LoadingSkeleton';
import { StatusBadge } from '@/components/common/StatusBadge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { formatDate } from '@/lib/utils';
import { repositories } from '@/services/repositories';
import type { DashboardStats } from '@/types';

export default function AdminDashboardPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let active = true;
    repositories.dashboard
      .getDashboardStats()
      .then((data) => {
        if (active) setStats(data);
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  if (isLoading || !stats) {
    return (
      <div className="space-y-6">
        <h1 className="text-2xl font-bold text-slate-900">Dashboard</h1>
        <CardsSkeleton count={8} />
      </div>
    );
  }

  const kpis = [
    {
      label: 'Total Students',
      value: stats.totalStudents,
      icon: Users,
      tone: 'bg-blue-50 text-blue-700',
      href: '/admin/students',
    },
    {
      label: 'Active Students',
      value: stats.activeStudents,
      icon: UserCheck,
      tone: 'bg-emerald-50 text-emerald-700',
      href: '/admin/students',
    },
    {
      label: 'Inactive Students',
      value: stats.inactiveStudents,
      icon: UserX,
      tone: 'bg-rose-50 text-rose-700',
      href: '/admin/students',
    },
    {
      label: 'Total Courses',
      value: stats.totalCourses,
      icon: BookOpen,
      tone: 'bg-indigo-50 text-indigo-700',
      href: '/admin/courses',
    },
    {
      label: 'Published Courses',
      value: stats.publishedCourses,
      icon: CheckCircle2,
      tone: 'bg-emerald-50 text-emerald-700',
      href: '/admin/courses',
    },
    {
      label: 'Course Assignments',
      value: stats.totalAssignments,
      icon: Layers,
      tone: 'bg-sky-50 text-sky-700',
      href: '/admin/assignments',
    },
    {
      label: 'Total Enquiries',
      value: stats.totalEnquiries,
      icon: MessageSquare,
      tone: 'bg-slate-100 text-slate-700',
      href: '/admin/contact-enquiries',
    },
    {
      label: 'Fault Brands Covered',
      value: stats.totalFaultBrands,
      icon: Smartphone,
      tone: 'bg-cyan-50 text-cyan-700',
      href: '/admin/fault-findings',
    },
    {
      label: 'Fault Device Models',
      value: stats.totalFaultModels,
      icon: Cpu,
      tone: 'bg-violet-50 text-violet-700',
      href: '/admin/fault-findings',
    },
    {
      label: 'Fault Finding PDFs',
      value: stats.totalFaultPdfs,
      icon: FileText,
      tone: 'bg-teal-50 text-teal-700',
      href: '/admin/fault-findings',
    },
    {
      label: 'New / Pending Enquiries',
      value: stats.newEnquiries,
      icon: Sparkles,
      tone: 'bg-amber-50 text-amber-700',
      href: '/admin/contact-enquiries',
    },
  ];

  return (
    <div className="space-y-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            LMS Overview Dashboard
          </h1>
          <p className="text-sm text-muted-foreground">
            Real-time student, course, assignment, and enquiry metrics from your LMS backend.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" asChild>
            <Link href="/admin/fault-findings">Fault Findings</Link>
          </Button>
          <Button variant="outline" size="sm" asChild>
            <Link href="/admin/assignments">Assign Courses</Link>
          </Button>
          <Button size="sm" asChild>
            <Link href="/admin/courses">Manage Courses</Link>
          </Button>
        </div>
      </div>

      {/* KPI Grid */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {kpis.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <Link key={kpi.label} href={kpi.href}>
              <Card className="transition-all hover:border-blue-300 hover:shadow-sm">
                <CardContent className="flex items-center justify-between pt-6">
                  <div>
                    <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                      {kpi.label}
                    </p>
                    <p className="mt-2 text-3xl font-bold text-slate-900">
                      {kpi.value}
                    </p>
                  </div>
                  <div
                    className={`flex h-11 w-11 items-center justify-center rounded-xl ${kpi.tone}`}
                  >
                    <Icon className="h-5 w-5" />
                  </div>
                </CardContent>
              </Card>
            </Link>
          );
        })}
      </div>

      {/* Charts */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Student Registrations</CardTitle>
            <CardDescription>
              Monthly student onboarding activity
            </CardDescription>
          </CardHeader>
          <CardContent className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stats.monthlyRegistrations}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="month" fontSize={12} stroke="#64748b" />
                <YAxis allowDecimals={false} fontSize={12} stroke="#64748b" />
                <Tooltip />
                <Bar
                  dataKey="students"
                  name="Students"
                  fill="#1d4ed8"
                  radius={[6, 6, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Course Enrollments</CardTitle>
            <CardDescription>
              Active student assignments per course
            </CardDescription>
          </CardHeader>
          <CardContent className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stats.courseEnrollments} layout="vertical" margin={{ left: 20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis type="number" allowDecimals={false} fontSize={12} stroke="#64748b" />
                <YAxis
                  dataKey="courseTitle"
                  type="category"
                  width={150}
                  fontSize={11}
                  stroke="#64748b"
                />
                <Tooltip />
                <Bar
                  dataKey="students"
                  name="Enrolled"
                  fill="#0284c7"
                  radius={[0, 6, 6, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Recent Activity */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>Recent Student Registrations</CardTitle>
              <CardDescription>Latest students added to the LMS</CardDescription>
            </div>
            <Button variant="ghost" size="sm" asChild>
              <Link href="/admin/students">
                View All <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </Button>
          </CardHeader>
          <CardContent className="space-y-3">
            {stats.recentStudents.map((stu) => (
              <div
                key={stu.id}
                className="flex items-center justify-between rounded-lg border border-border px-3.5 py-2.5"
              >
                <div>
                  <p className="text-sm font-semibold text-slate-900">
                    {stu.fullName}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {stu.mobileNumber} • Joined {formatDate(stu.registrationDate)}
                  </p>
                </div>
                <StatusBadge status={stu.status} />
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>Recent Contact Enquiries</CardTitle>
              <CardDescription>Latest enquiries from the public website</CardDescription>
            </div>
            <Button variant="ghost" size="sm" asChild>
              <Link href="/admin/contact-enquiries">
                Manage <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </Button>
          </CardHeader>
          <CardContent className="space-y-3">
            {stats.recentEnquiries.map((enq) => (
              <div
                key={enq.id}
                className="flex items-center justify-between gap-3 rounded-lg border border-border px-3.5 py-2.5"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-slate-900">
                    {enq.subject}
                  </p>
                  <p className="truncate text-xs text-muted-foreground">
                    {enq.fullName} ({enq.mobileNumber}) • {formatDate(enq.submittedAt)}
                  </p>
                </div>
                <StatusBadge status={enq.status} />
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
