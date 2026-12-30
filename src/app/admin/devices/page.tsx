'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  RefreshCw,
  RotateCcw,
  Search,
  ShieldOff,
  Smartphone,
} from 'lucide-react';
import { toast } from 'sonner';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { EmptyState } from '@/components/common/EmptyState';
import { TableSkeleton } from '@/components/common/LoadingSkeleton';
import { PaginationControls } from '@/components/common/PaginationControls';
import { StatusBadge } from '@/components/common/StatusBadge';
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
import { formatDate, formatDateTime } from '@/lib/utils';
import { repositories } from '@/services/repositories';
import type { DeviceBindingView } from '@/types';

import { getFriendlyErrorMessage } from '@/lib/errors';
const PAGE_SIZE = 10;

export default function AdminDevicesPage() {
  const [devices, setDevices] = useState<DeviceBindingView[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [page, setPage] = useState(1);

  const [deactivateTarget, setDeactivateTarget] =
    useState<DeviceBindingView | null>(null);
  const [resetTarget, setResetTarget] = useState<DeviceBindingView | null>(null);
  const [reactivateTarget, setReactivateTarget] =
    useState<DeviceBindingView | null>(null);
  const [newDeviceName, setNewDeviceName] = useState('');
  const [actionBusy, setActionBusy] = useState(false);

  const loadDevices = async () => {
    setIsLoading(true);
    try {
      const list = await repositories.devices.getAllDeviceBindings();
      setDevices(list);
    } catch (err) {
      toast.error(getFriendlyErrorMessage(err, 'Failed to load devices.'));
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    repositories.devices
      .getAllDeviceBindings()
      .then((list) => {
        if (active) setDevices(list);
      })
      .catch((err) => {
        toast.error(getFriendlyErrorMessage(err, 'Failed to load devices.'));
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return devices.filter((d) => {
      const matchesStatus = statusFilter === 'all' || d.status === statusFilter;
      const matchesQuery =
        !q ||
        d.studentName.toLowerCase().includes(q) ||
        d.studentMobile.toLowerCase().includes(q) ||
        d.deviceName.toLowerCase().includes(q);
      return matchesStatus && matchesQuery;
    });
  }, [devices, search, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const paginated = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const handleActivate = async (binding: DeviceBindingView) => {
    try {
      await repositories.devices.activateDevice(binding.studentId);
      toast.success(`Device activated for ${binding.studentName}`);
      await loadDevices();
    } catch (err) {
      toast.error(getFriendlyErrorMessage(err, 'Failed to activate device.'));
    }
  };

  const handleConfirmDeactivate = async () => {
    if (!deactivateTarget) return;
    setActionBusy(true);
    try {
      await repositories.devices.deactivateDevice(deactivateTarget.studentId);
      toast.success(`Device deactivated for ${deactivateTarget.studentName}`);
      setDeactivateTarget(null);
      await loadDevices();
    } catch (err) {
      toast.error(getFriendlyErrorMessage(err, 'Failed to deactivate device.'));
    } finally {
      setActionBusy(false);
    }
  };

  const handleConfirmReactivate = async () => {
    if (!reactivateTarget) return;
    setActionBusy(true);
    try {
      await repositories.devices.reactivateOnNewDevice(reactivateTarget.studentId, {
        deviceName: newDeviceName.trim() || undefined,
      });
      toast.success(
        `Student ${reactivateTarget.studentName} authorized to bind a new device`
      );
      setReactivateTarget(null);
      setNewDeviceName('');
      await loadDevices();
    } catch (err) {
      toast.error(getFriendlyErrorMessage(err, 'Reactivation failed.'));
    } finally {
      setActionBusy(false);
    }
  };

  const handleConfirmReset = async () => {
    if (!resetTarget) return;
    setActionBusy(true);
    try {
      await repositories.devices.resetDeviceBinding(resetTarget.studentId);
      toast.success(`Device binding cleared for ${resetTarget.studentName}`);
      setResetTarget(null);
      await loadDevices();
    } catch (err) {
      toast.error(getFriendlyErrorMessage(err, 'Reset failed.'));
    } finally {
      setActionBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Device Activation &amp; Binding Management
        </h1>
        <p className="text-sm text-muted-foreground">
          Enforce one active Android device per student. Internal device identifiers remain hidden and protected server-side.
        </p>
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
              placeholder="Search by student name, mobile, or device name…"
              className="pl-9"
            />
          </div>
          <div className="w-full sm:w-48">
            <Select
              value={statusFilter}
              onValueChange={(v) => {
                setStatusFilter(v);
                setPage(1);
              }}
            >
              <SelectTrigger>
                <SelectValue placeholder="Filter status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Devices</SelectItem>
                <SelectItem value="active">Active</SelectItem>
                <SelectItem value="deactivated">Deactivated</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {isLoading ? (
        <TableSkeleton rows={5} />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={Smartphone}
          title="No device bindings found"
          description="Registered student Android devices appear here once students log in."
        />
      ) : (
        <Card className="overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Student</TableHead>
                <TableHead>Registered Device</TableHead>
                <TableHead>Model / OS</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Last Active</TableHead>
                <TableHead>Switches</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {paginated.map((binding) => (
                <TableRow key={binding.id}>
                  <TableCell>
                    <p className="font-semibold text-slate-900">{binding.studentName}</p>
                    <p className="text-xs text-muted-foreground">{binding.studentMobile}</p>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2 font-medium text-slate-800">
                      <Smartphone className="h-4 w-4 text-primary" />
                      {binding.deviceName}
                    </div>
                    <p className="text-[11px] text-muted-foreground">
                      Bound {formatDate(binding.boundAt)}
                    </p>
                  </TableCell>
                  <TableCell className="text-xs text-slate-600">
                    <p>{binding.deviceModel || '—'}</p>
                    <p className="text-muted-foreground">{binding.deviceOs || '—'}</p>
                  </TableCell>
                  <TableCell>
                    <StatusBadge status={binding.status} />
                  </TableCell>
                  <TableCell className="text-xs text-slate-600">
                    {formatDateTime(binding.lastActiveDate)}
                  </TableCell>
                  <TableCell className="text-xs font-medium text-slate-700">
                    {binding.reactivationCount}
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="inline-flex flex-wrap justify-end gap-1.5">
                      {binding.status === 'active' ? (
                        <Button
                          size="sm"
                          variant="outline"
                          className="text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                          onClick={() => setDeactivateTarget(binding)}
                        >
                          <ShieldOff className="h-3.5 w-3.5" />
                          Deactivate
                        </Button>
                      ) : (
                        <Button
                          size="sm"
                          variant="outline"
                          className="text-emerald-700 hover:bg-emerald-50"
                          onClick={() => handleActivate(binding)}
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Activate
                        </Button>
                      )}
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          setReactivateTarget(binding);
                          setNewDeviceName('');
                        }}
                      >
                        <RefreshCw className="h-3.5 w-3.5" />
                        Reactivate
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        title="Reset existing device binding"
                        onClick={() => setResetTarget(binding)}
                      >
                        <RotateCcw className="h-3.5 w-3.5 text-slate-500" />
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

      {/* Deactivate Confirmation */}
      <ConfirmDialog
        open={Boolean(deactivateTarget)}
        onOpenChange={(open) => !open && setDeactivateTarget(null)}
        title="Deactivate Device?"
        description={`Are you sure you want to deactivate ${deactivateTarget?.deviceName} for ${deactivateTarget?.studentName}? The student will lose app access until reactivated.`}
        confirmLabel="Deactivate Device"
        isLoading={actionBusy}
        onConfirm={handleConfirmDeactivate}
      />

      {/* Reset Binding Confirmation */}
      <ConfirmDialog
        open={Boolean(resetTarget)}
        onOpenChange={(open) => !open && setResetTarget(null)}
        title="Reset Device Binding?"
        description={`This removes the current device record (${resetTarget?.deviceName}) so ${resetTarget?.studentName} must bind a device upon next login.`}
        confirmLabel="Reset Binding"
        isLoading={actionBusy}
        onConfirm={handleConfirmReset}
      />

      {/* Reactivate on New Device Modal */}
      <Dialog
        open={Boolean(reactivateTarget)}
        onOpenChange={(open) => !open && setReactivateTarget(null)}
      >
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Reactivate Student on New Device</DialogTitle>
            <DialogDescription>
              Clears the previous backend binding for{' '}
              <strong>{reactivateTarget?.studentName}</strong> so their next login on the Android app securely binds the new device.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2 py-2">
            <Label htmlFor="new-dev-label">Expected Device Name (Optional)</Label>
            <Input
              id="new-dev-label"
              placeholder="e.g. Samsung Galaxy S24 (leave blank to capture on login)"
              value={newDeviceName}
              onChange={(e) => setNewDeviceName(e.target.value)}
            />
          </div>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setReactivateTarget(null)}
              disabled={actionBusy}
            >
              Cancel
            </Button>
            <Button
              type="button"
              onClick={handleConfirmReactivate}
              disabled={actionBusy}
            >
              {actionBusy ? 'Updating…' : 'Authorize New Device'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
