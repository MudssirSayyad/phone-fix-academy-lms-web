'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  Eye,
  MessageSquare,
  Search,
  Sparkles,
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
import { formatDateTime } from '@/lib/utils';
import { repositories } from '@/services/repositories';
import type { ContactEnquiry, EnquiryStatus } from '@/types';

import { getFriendlyErrorMessage } from '@/lib/errors';
const PAGE_SIZE = 10;

export default function AdminContactEnquiriesPage() {
  const [enquiries, setEnquiries] = useState<ContactEnquiry[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [sortOrder, setSortOrder] = useState<'latest' | 'oldest'>('latest');
  const [page, setPage] = useState(1);

  const [selectedEnquiry, setSelectedEnquiry] = useState<ContactEnquiry | null>(null);
  const [editStatus, setEditStatus] = useState<EnquiryStatus>('New');
  const [adminNotes, setAdminNotes] = useState('');
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<ContactEnquiry | null>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);

  const loadEnquiries = async () => {
    setIsLoading(true);
    try {
      const list = await repositories.enquiries.getAllEnquiries();
      setEnquiries(list);
    } catch (err) {
      toast.error(getFriendlyErrorMessage(err, 'Failed to load enquiries.'));
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    repositories.enquiries
      .getAllEnquiries()
      .then((list) => {
        if (active) setEnquiries(list);
      })
      .catch((err) => {
        toast.error(getFriendlyErrorMessage(err, 'Failed to load enquiries.'));
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const newCount = useMemo(
    () => enquiries.filter((e) => e.status === 'New').length,
    [enquiries]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = enquiries.filter((e) => {
      const matchesStatus = statusFilter === 'all' || e.status === statusFilter;
      const matchesQuery =
        !q ||
        e.fullName.toLowerCase().includes(q) ||
        e.mobileNumber.toLowerCase().includes(q) ||
        e.subject.toLowerCase().includes(q);
      return matchesStatus && matchesQuery;
    });

    return list.sort((a, b) =>
      sortOrder === 'latest'
        ? b.submittedAt.localeCompare(a.submittedAt)
        : a.submittedAt.localeCompare(b.submittedAt)
    );
  }, [enquiries, search, statusFilter, sortOrder]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const paginated = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const openDetailModal = (enquiry: ContactEnquiry) => {
    setSelectedEnquiry(enquiry);
    setEditStatus(enquiry.status);
    setAdminNotes(enquiry.adminNotes ?? '');
  };

  const handleSaveDetail = async () => {
    if (!selectedEnquiry) return;
    setSaving(true);
    try {
      await repositories.enquiries.updateEnquiry(selectedEnquiry.id, {
        status: editStatus,
        adminNotes: adminNotes.trim(),
      });
      toast.success('Enquiry updated');
      setSelectedEnquiry(null);
      await loadEnquiries();
    } catch (err) {
      toast.error(getFriendlyErrorMessage(err, 'Failed to update enquiry.'));
    } finally {
      setSaving(false);
    }
  };

  const handleQuickStatus = async (enquiry: ContactEnquiry, status: EnquiryStatus) => {
    try {
      await repositories.enquiries.updateEnquiry(enquiry.id, { status });
      toast.success(`Marked as ${status}`);
      await loadEnquiries();
    } catch (err) {
      toast.error(getFriendlyErrorMessage(err, 'Status update failed.'));
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleteBusy(true);
    try {
      await repositories.enquiries.deleteEnquiry(deleteTarget.id);
      toast.success('Enquiry deleted');
      setDeleteTarget(null);
      await loadEnquiries();
    } catch (err) {
      toast.error(getFriendlyErrorMessage(err, 'Failed to delete enquiry.'));
    } finally {
      setDeleteBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              Contact Enquiries
            </h1>
            {newCount > 0 ? (
              <Badge variant="warning" className="gap-1">
                <Sparkles className="h-3 w-3" />
                {newCount} New
              </Badge>
            ) : null}
          </div>
          <p className="text-sm text-muted-foreground">
            Manage enquiries submitted from the public website Contact Us page.
          </p>
        </div>
      </div>

      {/* Filters */}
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
              placeholder="Search by name, mobile number, or subject…"
              className="pl-9"
            />
          </div>
          <div className="w-full sm:w-44">
            <Select
              value={statusFilter}
              onValueChange={(v) => {
                setStatusFilter(v);
                setPage(1);
              }}
            >
              <SelectTrigger>
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Statuses</SelectItem>
                <SelectItem value="New">New</SelectItem>
                <SelectItem value="In Progress">In Progress</SelectItem>
                <SelectItem value="Resolved">Resolved</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="w-full sm:w-44">
            <Select
              value={sortOrder}
              onValueChange={(v: 'latest' | 'oldest') => setSortOrder(v)}
            >
              <SelectTrigger>
                <SelectValue placeholder="Sort by" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="latest">Latest First</SelectItem>
                <SelectItem value="oldest">Oldest First</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {isLoading ? (
        <TableSkeleton rows={5} />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={MessageSquare}
          title="No enquiries found"
          description="Website Contact Us submissions will appear here automatically."
        />
      ) : (
        <Card className="overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Mobile / Email</TableHead>
                <TableHead>Subject</TableHead>
                <TableHead>Submission Date</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {paginated.map((enq) => (
                <TableRow
                  key={enq.id}
                  className={enq.status === 'New' ? 'bg-blue-50/40' : undefined}
                >
                  <TableCell>
                    <div className="flex items-center gap-2">
                      {enq.status === 'New' ? (
                        <span
                          className="h-2 w-2 rounded-full bg-blue-600"
                          title="New Enquiry"
                        />
                      ) : null}
                      <span className="font-semibold text-slate-900">
                        {enq.fullName}
                      </span>
                    </div>
                  </TableCell>
                  <TableCell className="text-xs">
                    <p className="font-medium text-slate-800">{enq.mobileNumber}</p>
                    <p className="text-muted-foreground">{enq.email || '—'}</p>
                  </TableCell>
                  <TableCell>
                    <p className="max-w-xs truncate font-medium text-slate-800">
                      {enq.subject}
                    </p>
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground">
                    {formatDateTime(enq.submittedAt)}
                  </TableCell>
                  <TableCell>
                    <StatusBadge status={enq.status} />
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="inline-flex items-center gap-1">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => openDetailModal(enq)}
                      >
                        <Eye className="h-3.5 w-3.5" />
                        View
                      </Button>
                      {enq.status !== 'Resolved' ? (
                        <Button
                          size="sm"
                          variant="ghost"
                          className="text-xs text-emerald-700 hover:bg-emerald-50"
                          onClick={() => handleQuickStatus(enq, 'Resolved')}
                        >
                          Resolve
                        </Button>
                      ) : null}
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => setDeleteTarget(enq)}
                        title="Delete enquiry"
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

      {/* Enquiry Detail Modal */}
      <Dialog
        open={Boolean(selectedEnquiry)}
        onOpenChange={(open) => !open && setSelectedEnquiry(null)}
      >
        <DialogContent className="max-w-lg">
          {selectedEnquiry ? (
            <>
              <DialogHeader>
                <DialogTitle>{selectedEnquiry.subject}</DialogTitle>
                <DialogDescription>
                  From {selectedEnquiry.fullName} • {selectedEnquiry.mobileNumber}
                  {selectedEnquiry.email ? ` • ${selectedEnquiry.email}` : ''}
                </DialogDescription>
              </DialogHeader>

              <div className="space-y-4">
                <div className="rounded-xl border border-border bg-slate-50 p-4 text-sm text-slate-700">
                  <p className="mb-1 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Enquiry Message
                  </p>
                  <p className="whitespace-pre-wrap leading-relaxed">
                    {selectedEnquiry.message}
                  </p>
                  <p className="mt-3 text-xs text-muted-foreground">
                    Submitted: {formatDateTime(selectedEnquiry.submittedAt)}
                  </p>
                </div>

                <div className="space-y-1.5">
                  <Label>Enquiry Status</Label>
                  <Select
                    value={editStatus}
                    onValueChange={(v: EnquiryStatus) => setEditStatus(v)}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="New">New</SelectItem>
                      <SelectItem value="In Progress">In Progress</SelectItem>
                      <SelectItem value="Resolved">Resolved</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="enq-notes">Internal Admin Notes</Label>
                  <Textarea
                    id="enq-notes"
                    rows={3}
                    placeholder="Record call outcomes, enrollment follow-ups, etc."
                    value={adminNotes}
                    onChange={(e) => setAdminNotes(e.target.value)}
                  />
                </div>
              </div>

              <DialogFooter>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setSelectedEnquiry(null)}
                >
                  Close
                </Button>
                <Button type="button" onClick={handleSaveDetail} disabled={saving}>
                  {saving ? 'Saving…' : 'Save Update'}
                </Button>
              </DialogFooter>
            </>
          ) : null}
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title="Delete Enquiry?"
        description={`Are you sure you want to permanently remove the enquiry from ${deleteTarget?.fullName}?`}
        confirmLabel="Delete Enquiry"
        isLoading={deleteBusy}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
