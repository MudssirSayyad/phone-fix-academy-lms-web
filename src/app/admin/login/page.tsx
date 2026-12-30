'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { ArrowLeft, Lock } from 'lucide-react';
import { toast } from 'sonner';
import { CircuitDoodlePattern } from '@/components/common/CircuitDoodlePattern';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useAdminAuth } from '@/features/auth/AuthContext';

import { getFriendlyErrorMessage } from '@/lib/errors';
const loginSchema = z.object({
  email: z.string().trim().email('Please enter a valid admin email'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

type LoginFormValues = z.infer<typeof loginSchema>;

export default function AdminLoginPage() {
  const { admin, isLoading, signIn } = useAdminAuth();
  const router = useRouter();

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  });

  useEffect(() => {
    if (!isLoading && admin) {
      router.replace('/admin/dashboard');
    }
  }, [admin, isLoading, router]);

  const onSubmit = async (values: LoginFormValues) => {
    try {
      await signIn(values.email, values.password);
      toast.success('Welcome back to the LMS Admin Panel');
      router.replace('/admin/dashboard');
    } catch (err) {
      toast.error(getFriendlyErrorMessage(err, 'Authentication failed.'));
    }
  };

  return (
    <div className="relative flex min-h-screen flex-col justify-center overflow-hidden bg-slate-950 px-4 py-12 sm:px-6">
      <CircuitDoodlePattern variant="dark" />
      <div className="relative z-10 mx-auto w-full max-w-md space-y-6">
        <div className="flex items-center justify-between">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-sm text-slate-400 hover:text-white"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Website
          </Link>
        </div>

        <Card className="border-slate-800 bg-white shadow-2xl">
          <CardHeader className="space-y-3 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center overflow-hidden rounded-2xl border border-slate-200 bg-white p-1 shadow-sm">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/app-logo.png"
                alt="Phone Fix Academy"
                className="h-full w-full rounded-xl object-cover"
              />
            </div>
            <div>
              <CardTitle className="text-2xl">Phone Fix Academy Admin</CardTitle>
              <CardDescription className="mt-1">
                Authorized academy administrators only.
              </CardDescription>
            </div>
          </CardHeader>

          <CardContent className="space-y-5">
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
              <div className="space-y-1.5">
                <Label htmlFor="email">Admin Email</Label>
                <Input
                  id="email"
                  type="email"
                  autoComplete="email"
                  placeholder="admin@phonefixacademy.in"
                  {...register('email')}
                />
                {errors.email ? (
                  <p className="text-xs text-destructive">{errors.email.message}</p>
                ) : null}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="password">Password</Label>
                <Input
                  id="password"
                  type="password"
                  autoComplete="current-password"
                  placeholder="Enter your password"
                  {...register('password')}
                />
                {errors.password ? (
                  <p className="text-xs text-destructive">{errors.password.message}</p>
                ) : null}
              </div>

              <Button type="submit" className="w-full" size="lg" disabled={isSubmitting}>
                <Lock className="h-4 w-4" />
                {isSubmitting ? 'Signing In…' : 'Sign In to Admin Panel'}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
