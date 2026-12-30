'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Bell,
  BookOpen,
  ChevronRight,
  Cpu,
  ExternalLink,
  FileText,
  Globe,
  LayoutDashboard,
  Layers,
  LogOut,
  Menu,
  MessageSquare,
  Quote,
  Settings,
  Smartphone,
  Users,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useAdminAuth } from '@/features/auth/AuthContext';
import { cn } from '@/lib/utils';
import { repositories } from '@/services/repositories';

interface NavItem {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  badgeKey?: 'newEnquiries';
}

const ADMIN_NAV_ITEMS: NavItem[] = [
  { href: '/admin/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/admin/students', label: 'Students', icon: Users },
  { href: '/admin/courses', label: 'Courses & Folders', icon: BookOpen },
  { href: '/admin/notes', label: 'Course Notes (PDF)', icon: FileText },
  { href: '/admin/fault-findings', label: 'Fault Findings', icon: Cpu },
  { href: '/admin/assignments', label: 'Assignments', icon: Layers },
  { href: '/admin/devices', label: 'Devices', icon: Smartphone },
  {
    href: '/admin/contact-enquiries',
    label: 'Contact Enquiries',
    icon: MessageSquare,
    badgeKey: 'newEnquiries',
  },
  { href: '/admin/notifications', label: 'Notifications', icon: Bell },
  { href: '/admin/testimonials', label: 'Testimonials', icon: Quote },
  { href: '/admin/website-content', label: 'Website Content', icon: Globe },
  { href: '/admin/settings', label: 'Settings', icon: Settings },
];

const BREADCRUMB_LABELS: Record<string, string> = {
  admin: 'Admin',
  dashboard: 'Dashboard',
  students: 'Students',
  courses: 'Courses & Folders',
  lessons: 'Folders & Videos',
  notes: 'Course Notes',
  'fault-findings': 'Fault Findings',
  assignments: 'Assignments',
  devices: 'Devices',
  'contact-enquiries': 'Contact Enquiries',
  notifications: 'Notifications',
  testimonials: 'Testimonials',
  'website-content': 'Website Content',
  settings: 'Settings',
};

export function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { admin, signOut } = useAdminAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [newEnquiryCount, setNewEnquiryCount] = useState(0);

  useEffect(() => {
    let active = true;
    const loadCounts = async () => {
      try {
        const enquiries = await repositories.enquiries.getAllEnquiries();
        if (active) {
          setNewEnquiryCount(enquiries.filter((e) => e.status === 'New').length);
        }
      } catch {
        // Ignore badge count errors
      }
    };
    loadCounts();
    return () => {
      active = false;
    };
  }, [pathname]);

  const handleSignOut = async () => {
    await signOut();
    toast.success('Signed out successfully');
    router.replace('/admin/login');
  };

  const segments = pathname.split('/').filter(Boolean);
  const initials =
    admin?.displayName
      ?.split(' ')
      .map((p) => p[0])
      .join('')
      .slice(0, 2)
      .toUpperCase() || 'AD';

  const SidebarContent = (
    <div className="flex h-full flex-col bg-slate-950 text-slate-200">
      <div className="flex h-16 items-center justify-between border-b border-slate-800 px-5">
        <Link href="/admin/dashboard" className="flex items-center gap-2.5">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/images/app-logo.png"
            alt="Phone Fix Academy"
            className="h-9 w-9 rounded-lg object-cover bg-white p-0.5"
          />
          <div className="leading-tight">
            <span className="block text-sm font-bold text-white">Phone Fix Academy</span>
            <span className="block text-[11px] text-slate-400">Admin Console</span>
          </div>
        </Link>
        <button
          type="button"
          className="rounded-md p-1 text-slate-400 hover:bg-slate-800 hover:text-white lg:hidden cursor-pointer"
          onClick={() => setSidebarOpen(false)}
          aria-label="Close sidebar"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4" aria-label="Admin navigation">
        {ADMIN_NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active =
            pathname === item.href || pathname.startsWith(`${item.href}/`);
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setSidebarOpen(false)}
              className={cn(
                'flex items-center justify-between rounded-lg px-3 py-2.5 text-sm font-medium transition-colors',
                active
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'text-slate-300 hover:bg-slate-900 hover:text-white'
              )}
            >
              <span className="flex items-center gap-3">
                <Icon className="h-4 w-4 shrink-0" />
                {item.label}
              </span>
              {item.badgeKey === 'newEnquiries' && newEnquiryCount > 0 ? (
                <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-amber-400 px-1.5 text-[11px] font-bold text-slate-950">
                  {newEnquiryCount}
                </span>
              ) : null}
            </Link>
          );
        })}
      </nav>

      <div className="border-t border-slate-800 p-3 space-y-2">
        <Link
          href="/"
          target="_blank"
          className="flex items-center justify-between rounded-lg px-3 py-2 text-xs font-medium text-slate-300 transition-colors hover:bg-slate-900 hover:text-white"
        >
          <span>View Public Website</span>
          <ExternalLink className="h-3.5 w-3.5" />
        </Link>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-slate-50">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 border-r border-slate-800 lg:block">
        <div className="sticky top-0 h-screen">{SidebarContent}</div>
      </aside>

      {/* Mobile Sidebar Overlay */}
      {sidebarOpen ? (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-950/60"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className="relative z-10 w-68 max-w-[85vw]">{SidebarContent}</aside>
        </div>
      ) : null}

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-border bg-white px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="lg:hidden"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </Button>

            {/* Breadcrumbs */}
            <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-sm">
              {segments.map((seg, idx) => {
                const label = BREADCRUMB_LABELS[seg] || seg;
                const isLast = idx === segments.length - 1;
                const href = `/${segments.slice(0, idx + 1).join('/')}`;
                return (
                  <div key={href} className="flex items-center gap-1.5">
                    {idx > 0 ? (
                      <ChevronRight className="h-3.5 w-3.5 text-muted-foreground" />
                    ) : null}
                    {isLast ? (
                      <span className="font-semibold text-slate-900">{label}</span>
                    ) : (
                      <Link
                        href={seg === 'admin' ? '/admin/dashboard' : href}
                        className="text-muted-foreground hover:text-slate-900"
                      >
                        {label}
                      </Link>
                    )}
                  </div>
                );
              })}
            </nav>
          </div>

          {/* Right Profile Menu */}
          <div className="flex items-center gap-3">
            <Link
              href="/admin/contact-enquiries"
              className="relative rounded-lg p-2 text-slate-600 hover:bg-slate-100"
              title="New Contact Enquiries"
            >
              <MessageSquare className="h-5 w-5" />
              {newEnquiryCount > 0 ? (
                <span className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-600 px-1 text-[10px] font-bold text-white">
                  {newEnquiryCount}
                </span>
              ) : null}
            </Link>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  className="flex items-center gap-2.5 rounded-full border border-border bg-white py-1 pl-1 pr-3 text-left transition-colors hover:bg-slate-50 cursor-pointer"
                >
                  <Avatar className="h-8 w-8">
                    <AvatarFallback>{initials}</AvatarFallback>
                  </Avatar>
                  <div className="hidden leading-tight sm:block">
                    <p className="text-xs font-semibold text-slate-900">
                      {admin?.displayName}
                    </p>
                    <p className="text-[11px] text-muted-foreground">
                      {admin?.email}
                    </p>
                  </div>
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuLabel>
                  <p className="text-xs font-semibold text-slate-900">
                    {admin?.displayName}
                  </p>
                  <p className="text-[11px] font-normal text-muted-foreground">
                    Role: {admin?.role}
                  </p>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild>
                  <Link href="/admin/settings">
                    <Settings className="h-4 w-4" />
                    Admin Settings
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link href="/" target="_blank">
                    <Globe className="h-4 w-4" />
                    Public Website
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onClick={handleSignOut}
                  className="text-red-600 focus:bg-red-50 focus:text-red-700"
                >
                  <LogOut className="h-4 w-4" />
                  Sign Out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
