'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { CheckCircle2, Loader2, Send } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { repositories } from '@/services/repositories';
import type { PublicCourseSummary } from '@/types';

import { getFriendlyErrorMessage } from '@/lib/errors';
const contactFormSchema = z.object({
  fullName: z.string().trim().min(2, 'Please enter your full name').max(120),
  mobileNumber: z
    .string()
    .trim()
    .regex(/^[+\d\s()-]{8,20}$/, 'Please enter a valid mobile number'),
  email: z
    .string()
    .trim()
    .email('Please enter a valid email address')
    .max(160)
    .optional()
    .or(z.literal('')),
  interestedCourse: z.string().trim().max(180).optional().or(z.literal('')),
  message: z
    .string()
    .trim()
    .min(10, 'Please write at least 10 characters')
    .max(2000),
  website: z.string().max(200).optional(),
});

type ContactFormValues = z.infer<typeof contactFormSchema>;

interface ContactEnquiryFormProps {
  courses: PublicCourseSummary[];
}

export function ContactEnquiryForm({ courses }: ContactEnquiryFormProps) {
  const searchParams = useSearchParams();
  const preselectedCourse = searchParams.get('course') ?? '';
  const preselectedSubject = searchParams.get('subject') ?? '';
  const [submitted, setSubmitted] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<ContactFormValues>({
    resolver: zodResolver(contactFormSchema),
    mode: 'onChange',
    defaultValues: {
      fullName: '',
      mobileNumber: '',
      email: '',
      interestedCourse: preselectedCourse || preselectedSubject || '',
      message: '',
      website: '',
    },
  });

  useEffect(() => {
    if (preselectedCourse) {
      setValue('interestedCourse', preselectedCourse, { shouldValidate: true });
    } else if (preselectedSubject) {
      setValue('interestedCourse', preselectedSubject, { shouldValidate: true });
    }
  }, [preselectedCourse, preselectedSubject, setValue]);

  const onSubmit = async (values: ContactFormValues) => {
    if (isSubmitting) return;
    try {
      const subject = values.interestedCourse?.trim()
        ? `Enquiry: ${values.interestedCourse.trim()}`
        : preselectedSubject || 'Admission Enquiry';

      await repositories.enquiries.submitPublicEnquiry({
        fullName: values.fullName,
        mobileNumber: values.mobileNumber,
        email: values.email || undefined,
        interestedCourse: values.interestedCourse || undefined,
        subject,
        message: values.message,
        website: values.website || '',
      });
      setSubmitted(true);
      toast.success('Enquiry submitted! Our academy team will contact you soon.');
      reset({
        fullName: '',
        mobileNumber: '',
        email: '',
        interestedCourse: '',
        message: '',
        website: '',
      });
    } catch (err) {
      // Preserve form data when submission fails
      toast.error(getFriendlyErrorMessage(err, 'Unable to submit enquiry. Please try again or contact us on WhatsApp.'));
    }
  };

  if (submitted) {
    return (
      <div className="flex flex-col items-center rounded-2xl border border-emerald-200 bg-emerald-50/70 px-6 py-12 text-center">
        <div className="flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-[#16A34A]">
          <CheckCircle2 className="h-8 w-8" aria-hidden="true" />
        </div>
        <h2 className="mt-4 font-heading text-2xl font-bold text-[#0F172A]">
          Thank You! Enquiry Received
        </h2>
        <p className="mt-2 max-w-md text-sm leading-relaxed text-[#475569]">
          Your admission enquiry has been received. Our team will reach out to your mobile number shortly.
        </p>
        <Button
          type="button"
          variant="outline"
          className="mt-6 rounded-[8px] bg-white"
          onClick={() => setSubmitted(false)}
        >
          Send Another Enquiry
        </Button>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      noValidate
      className="space-y-5"
      aria-label="Admission enquiry form"
    >
      {/* Hidden Honeypot Anti-Spam Input */}
      <div className="sr-only" aria-hidden="true">
        <label htmlFor="enq-website">Website</label>
        <input
          id="enq-website"
          type="text"
          tabIndex={-1}
          autoComplete="off"
          {...register('website')}
        />
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="enq-name" className="text-[#0F172A]">
            Full Name <span className="text-[#DC2626]">*</span>
          </Label>
          <Input
            id="enq-name"
            placeholder="Enter your full name"
            autoComplete="name"
            aria-invalid={Boolean(errors.fullName)}
            aria-describedby={errors.fullName ? 'enq-name-error' : undefined}
            className="h-11"
            {...register('fullName')}
          />
          {errors.fullName ? (
            <p id="enq-name-error" role="alert" className="text-xs text-[#DC2626]">
              {errors.fullName.message}
            </p>
          ) : null}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="enq-mobile" className="text-[#0F172A]">
            Mobile Number <span className="text-[#DC2626]">*</span>
          </Label>
          <Input
            id="enq-mobile"
            type="tel"
            placeholder="+91 7350556242"
            autoComplete="tel"
            aria-invalid={Boolean(errors.mobileNumber)}
            aria-describedby={errors.mobileNumber ? 'enq-mobile-error' : undefined}
            className="h-11"
            {...register('mobileNumber')}
          />
          {errors.mobileNumber ? (
            <p id="enq-mobile-error" role="alert" className="text-xs text-[#DC2626]">
              {errors.mobileNumber.message}
            </p>
          ) : null}
        </div>
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="enq-email" className="text-[#0F172A]">
            Email Address <span className="text-xs text-[#64748B]">(Optional)</span>
          </Label>
          <Input
            id="enq-email"
            type="email"
            placeholder="you@example.com"
            autoComplete="email"
            aria-invalid={Boolean(errors.email)}
            aria-describedby={errors.email ? 'enq-email-error' : undefined}
            className="h-11"
            {...register('email')}
          />
          {errors.email ? (
            <p id="enq-email-error" role="alert" className="text-xs text-[#DC2626]">
              {errors.email.message}
            </p>
          ) : null}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="enq-course" className="text-[#0F172A]">
            Interested Course <span className="text-xs text-[#64748B]">(Optional)</span>
          </Label>
          <Select
            value={watch('interestedCourse') || 'none'}
            onValueChange={(v) =>
              setValue('interestedCourse', v === 'none' ? '' : v, {
                shouldValidate: true,
              })
            }
          >
            <SelectTrigger id="enq-course" className="h-11 bg-white">
              <SelectValue placeholder="Select a course (optional)" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="none">General Enquiry</SelectItem>
              {courses.map((course) => (
                <SelectItem key={course.id} value={course.title}>
                  {course.title}
                </SelectItem>
              ))}
              {preselectedSubject &&
              !courses.some((c) => c.title === preselectedSubject) ? (
                <SelectItem value={preselectedSubject}>
                  {preselectedSubject}
                </SelectItem>
              ) : null}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="enq-message" className="text-[#0F172A]">
          Message <span className="text-[#DC2626]">*</span>
        </Label>
        <Textarea
          id="enq-message"
          rows={4}
          placeholder="Tell us what you want to learn, demo class preference, or your questions…"
          aria-invalid={Boolean(errors.message)}
          aria-describedby={errors.message ? 'enq-message-error' : undefined}
          {...register('message')}
        />
        {errors.message ? (
          <p id="enq-message-error" role="alert" className="text-xs text-[#DC2626]">
            {errors.message.message}
          </p>
        ) : null}
      </div>

      <div className="space-y-3 pt-1">
        <Button
          type="submit"
          size="lg"
          disabled={isSubmitting}
          className="w-full min-h-[46px] rounded-[8px] bg-[#2563EB] text-white hover:bg-[#1D4ED8] sm:w-auto sm:min-w-[200px]"
        >
          {isSubmitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              Submitting…
            </>
          ) : (
            <>
              <Send className="h-4 w-4" aria-hidden="true" />
              Submit Enquiry
            </>
          )}
        </Button>
        <p className="text-xs text-[#64748B]">
          By submitting this form, you agree that we may contact you regarding your enquiry. Read our{' '}
          <Link href="/privacy-policy" className="underline hover:text-[#2563EB]">
            Privacy Policy
          </Link>
          .
        </p>
      </div>
    </form>
  );
}
