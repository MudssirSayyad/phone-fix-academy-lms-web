import { Badge } from '@/components/ui/badge';

type StatusVariantMap = Record<
  string,
  'success' | 'warning' | 'destructive' | 'info' | 'secondary'
>;

const VARIANT_MAP: StatusVariantMap = {
  active: 'success',
  activated: 'success',
  published: 'success',
  enabled: 'success',
  sent: 'success',
  resolved: 'success',
  draft: 'warning',
  'in progress': 'warning',
  reset_required: 'warning',
  queued: 'warning',
  new: 'info',
  inactive: 'destructive',
  deactivated: 'destructive',
  disabled: 'destructive',
  revoked: 'destructive',
  failed: 'destructive',
  unbound: 'secondary',
};

const LABEL_MAP: Record<string, string> = {
  active: 'Active',
  inactive: 'Inactive',
  activated: 'Activated',
  deactivated: 'Deactivated',
  unbound: 'Unbound',
  published: 'Published',
  draft: 'Draft',
  enabled: 'Enabled',
  disabled: 'Disabled',
  revoked: 'Revoked',
  reset_required: 'Reset Required',
  sent: 'Sent',
  queued: 'Queued',
  failed: 'Failed',
  new: 'New',
  'in progress': 'In Progress',
  resolved: 'Resolved',
};

export function StatusBadge({ status }: { status: string }) {
  const key = status.toLowerCase();
  const variant = VARIANT_MAP[key] ?? 'secondary';
  const label = LABEL_MAP[key] ?? status;
  return <Badge variant={variant}>{label}</Badge>;
}
