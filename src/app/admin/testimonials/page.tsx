'use client';

import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Edit3, Plus, Quote, Star, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { EmptyState } from '@/components/common/EmptyState';
import { TableSkeleton } from '@/components/common/LoadingSkeleton';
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
import { Textarea } from '@/components/ui/textarea';
import { revalidatePublicWebsite } from '@/lib/adminRevalidate';
import { formatDate } from '@/lib/utils';
import { repositories } from '@/services/repositories';
import type { Testimonial } from '@/types';

import { getFriendlyErrorMessage } from '@/lib/errors';
const MAX_TESTIMONIALS = 5;

const testimonialSchema = z.object({
  studentName: z.string().trim().min(2, 'Student name is required'),
  roleOrBatch: z.string().trim().min(2, 'Batch or role is required'),
  city: z.string().trim().min(2, 'City is required'),
  rating: z.coerce.number().min(1).max(5),
  quote: z.string().trim().min(12, 'Please enter a meaningful testimonial quote').max(400),
  isPublished: z.boolean(),
});

type TestimonialFormValues = z.infer<typeof testimonialSchema>;

export default function AdminTestimonialsPage() {
  const [testimonials, setTestimonials] = useState<Testimonial[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [formOpen, setFormOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<Testimonial | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Testimonial | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<TestimonialFormValues>({
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    resolver: zodResolver(testimonialSchema) as any,
    defaultValues: {
      studentName: '',
      roleOrBatch: '',
      city: '',
      rating: 5,
      quote: '',
      isPublished: true,
    },
  });

  const loadTestimonials = async () => {
    setIsLoading(true);
    try {
      const list = await repositories.testimonials.getAllTestimonials();
      setTestimonials(list);
    } catch (err) {
      toast.error(getFriendlyErrorMessage(err, 'Failed to load testimonials.'));
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadTestimonials();
  }, []);

  const reachedLimit = testimonials.length >= MAX_TESTIMONIALS;

  const openCreateModal = () => {
    if (reachedLimit) {
      toast.error('Maximum of 5 testimonials reached. Delete one to add a new testimonial.');
      return;
    }
    setEditingItem(null);
    reset({
      studentName: '',
      roleOrBatch: '',
      city: '',
      rating: 5,
      quote: '',
      isPublished: true,
    });
    setFormOpen(true);
  };

  const openEditModal = (item: Testimonial) => {
    setEditingItem(item);
    reset({
      studentName: item.studentName,
      roleOrBatch: item.roleOrBatch,
      city: item.city,
      rating: item.rating,
      quote: item.quote,
      isPublished: item.isPublished,
    });
    setFormOpen(true);
  };

  const onSubmit = async (values: TestimonialFormValues) => {
    try {
      if (editingItem) {
        await repositories.testimonials.updateTestimonial(editingItem.id, values);
        toast.success('Testimonial updated');
      } else {
        await repositories.testimonials.createTestimonial(values);
        toast.success('Testimonial added to website');
      }
      setFormOpen(false);
      void revalidatePublicWebsite(['/']);
      await loadTestimonials();
    } catch (err) {
      toast.error(getFriendlyErrorMessage(err, 'Failed to save testimonial.'));
    }
  };

  const handleTogglePublish = async (item: Testimonial) => {
    try {
      await repositories.testimonials.updateTestimonial(item.id, {
        isPublished: !item.isPublished,
      });
      toast.success(
        !item.isPublished ? 'Testimonial published on website' : 'Testimonial hidden'
      );
      void revalidatePublicWebsite(['/']);
      await loadTestimonials();
    } catch (err) {
      toast.error(getFriendlyErrorMessage(err, 'Update failed.'));
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleteLoading(true);
    try {
      await repositories.testimonials.deleteTestimonial(deleteTarget.id);
      toast.success('Testimonial deleted');
      setDeleteTarget(null);
      void revalidatePublicWebsite(['/']);
      await loadTestimonials();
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
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              Website Testimonials
            </h1>
            <Badge variant={reachedLimit ? 'warning' : 'info'}>
              {testimonials.length} / {MAX_TESTIMONIALS} Used
            </Badge>
          </div>
          <p className="mt-1 text-sm text-muted-foreground">
            Add up to 5 student testimonials displayed on the public Phone Fix Academy website.
          </p>
        </div>
        <Button onClick={openCreateModal} disabled={reachedLimit}>
          <Plus className="h-4 w-4" />
          Add Testimonial
        </Button>
      </div>

      {isLoading ? (
        <TableSkeleton rows={4} />
      ) : testimonials.length === 0 ? (
        <EmptyState
          icon={Quote}
          title="No testimonials added yet"
          description="Add up to 5 alumni reviews to showcase on the public website."
          action={
            <Button onClick={openCreateModal}>
              <Plus className="h-4 w-4" />
              Add First Testimonial
            </Button>
          }
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {testimonials.map((item) => (
            <Card key={item.id} className="flex flex-col justify-between">
              <CardContent className="space-y-3 pt-6">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <h2 className="font-semibold text-slate-900">{item.studentName}</h2>
                      <button
                        type="button"
                        onClick={() => handleTogglePublish(item)}
                        className="cursor-pointer"
                      >
                        <StatusBadge
                          status={item.isPublished ? 'published' : 'draft'}
                        />
                      </button>
                    </div>
                    <p className="text-xs font-medium text-primary">
                      {item.roleOrBatch} • {item.city}
                    </p>
                  </div>
                  <div className="flex items-center gap-0.5 text-amber-500">
                    {Array.from({ length: item.rating }).map((_, idx) => (
                      <Star key={idx} className="h-3.5 w-3.5 fill-current" />
                    ))}
                  </div>
                </div>

                <p className="rounded-xl bg-slate-50 p-3.5 text-sm leading-relaxed text-slate-700">
                  &ldquo;{item.quote}&rdquo;
                </p>

                <div className="flex items-center justify-between pt-1 text-xs text-muted-foreground">
                  <span>Updated {formatDate(item.updatedAt)}</span>
                  <div className="flex items-center gap-1">
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => openEditModal(item)}
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                      Edit
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      className="text-rose-600"
                      onClick={() => setDeleteTarget(item)}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Delete
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Dialog open={formOpen} onOpenChange={setFormOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>
              {editingItem ? 'Edit Testimonial' : 'Add Website Testimonial'}
            </DialogTitle>
            <DialogDescription>
              Up to 5 testimonials can be stored and published on the home website.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="test-name">Student Name</Label>
                <Input
                  id="test-name"
                  placeholder="e.g. Sanket Patil"
                  {...register('studentName')}
                />
                {errors.studentName ? (
                  <p className="text-xs text-destructive">
                    {errors.studentName.message}
                  </p>
                ) : null}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="test-city">City</Label>
                <Input
                  id="test-city"
                  placeholder="e.g. Pune, Maharashtra"
                  {...register('city')}
                />
                {errors.city ? (
                  <p className="text-xs text-destructive">{errors.city.message}</p>
                ) : null}
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="test-batch">Course / Batch</Label>
                <Input
                  id="test-batch"
                  placeholder="e.g. Hardware & BGA Batch"
                  {...register('roleOrBatch')}
                />
                {errors.roleOrBatch ? (
                  <p className="text-xs text-destructive">
                    {errors.roleOrBatch.message}
                  </p>
                ) : null}
              </div>

              <div className="space-y-1.5">
                <Label>Rating</Label>
                <Select
                  value={String(watch('rating'))}
                  onValueChange={(v) => setValue('rating', Number(v))}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="5">5 Stars</SelectItem>
                    <SelectItem value="4">4 Stars</SelectItem>
                    <SelectItem value="3">3 Stars</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="test-quote">Student Review / Quote</Label>
              <Textarea
                id="test-quote"
                rows={4}
                placeholder="Write the student's genuine feedback about training and app..."
                {...register('quote')}
              />
              {errors.quote ? (
                <p className="text-xs text-destructive">{errors.quote.message}</p>
              ) : null}
            </div>

            <div className="flex items-center justify-between rounded-xl border border-border bg-slate-50 px-4 py-3">
              <div>
                <p className="text-sm font-medium">Publish on Website</p>
                <p className="text-xs text-muted-foreground">
                  Show this testimonial in the Home page Testimonials section
                </p>
              </div>
              <Switch
                checked={watch('isPublished')}
                onCheckedChange={(v) => setValue('isPublished', v)}
              />
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setFormOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting
                  ? 'Saving…'
                  : editingItem
                    ? 'Save Testimonial'
                    : 'Add Testimonial'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title="Delete Testimonial?"
        description={`Remove testimonial by "${deleteTarget?.studentName}" from the website?`}
        confirmLabel="Delete Testimonial"
        isLoading={deleteLoading}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
