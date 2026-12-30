'use client';

import { useMemo, useState } from 'react';
import { BookOpen, Search, X } from 'lucide-react';
import { CourseCard } from '@/components/website/courses/CourseCard';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import type { PublicCourseSummary } from '@/types';

interface CoursesCatalogClientProps {
  courses: PublicCourseSummary[];
}

export function CoursesCatalogClient({ courses }: CoursesCatalogClientProps) {
  const [search, setSearch] = useState('');
  const [levelFilter, setLevelFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');

  const categories = useMemo(() => {
    const unique = new Set<string>();
    courses.forEach((c) => {
      if (c.category?.trim()) unique.add(c.category.trim());
    });
    return Array.from(unique).sort((a, b) => a.localeCompare(b));
  }, [courses]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return courses.filter((course) => {
      const matchesLevel =
        levelFilter === 'all' || course.level === levelFilter;
      const matchesCategory =
        categoryFilter === 'all' || course.category === categoryFilter;
      const matchesQuery =
        !q ||
        course.title.toLowerCase().includes(q) ||
        course.shortDescription.toLowerCase().includes(q) ||
        course.category.toLowerCase().includes(q);
      return matchesLevel && matchesCategory && matchesQuery;
    });
  }, [courses, search, levelFilter, categoryFilter]);

  const hasFilters =
    Boolean(search.trim()) || levelFilter !== 'all' || categoryFilter !== 'all';

  const clearFilters = () => {
    setSearch('');
    setLevelFilter('all');
    setCategoryFilter('all');
  };

  return (
    <div className="space-y-8">
      {/* Filter Bar */}
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-[#F5F7FA] p-4 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]"
            aria-hidden="true"
          />
          <Input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search mobile repairing courses…"
            aria-label="Search courses"
            className="h-11 bg-white pl-9"
          />
        </div>

        <div className="grid grid-cols-2 gap-3 sm:flex">
          <Select value={levelFilter} onValueChange={setLevelFilter}>
            <SelectTrigger
              aria-label="Filter by course level"
              className="h-11 w-full bg-white sm:w-44"
            >
              <SelectValue placeholder="All Levels" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Levels</SelectItem>
              <SelectItem value="Beginner">Beginner</SelectItem>
              <SelectItem value="Intermediate">Intermediate</SelectItem>
              <SelectItem value="Advanced">Advanced</SelectItem>
            </SelectContent>
          </Select>

          {categories.length > 1 ? (
            <Select value={categoryFilter} onValueChange={setCategoryFilter}>
              <SelectTrigger
                aria-label="Filter by course category"
                className="h-11 w-full bg-white sm:w-48"
              >
                <SelectValue placeholder="All Categories" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Categories</SelectItem>
                {categories.map((cat) => (
                  <SelectItem key={cat} value={cat}>
                    {cat}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          ) : null}
        </div>

        {hasFilters ? (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={clearFilters}
            className="h-11 text-[#475569]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
            Clear
          </Button>
        ) : null}
      </div>

      {/* Results Count */}
      <p className="text-sm text-[#64748B]">
        Showing <span className="font-semibold text-[#0F172A]">{filtered.length}</span>{' '}
        {filtered.length === 1 ? 'course' : 'courses'}
      </p>

      {/* Grid / Empty State */}
      {filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-[#F5F7FA] px-6 py-16 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-white text-[#2563EB] shadow-xs">
            <BookOpen className="h-6 w-6" aria-hidden="true" />
          </div>
          <h2 className="mt-4 font-heading text-lg font-bold text-[#0F172A]">
            No courses match your search
          </h2>
          <p className="mt-1.5 max-w-md text-sm text-[#475569]">
            Try clearing your filters or searching with a different keyword.
          </p>
          {hasFilters ? (
            <Button
              type="button"
              onClick={clearFilters}
              className="mt-5 rounded-[8px] bg-[#2563EB] text-white hover:bg-[#1D4ED8]"
            >
              Show All Courses
            </Button>
          ) : null}
        </div>
      ) : (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((course) => (
            <CourseCard key={course.id} course={course} />
          ))}
        </div>
      )}
    </div>
  );
}
