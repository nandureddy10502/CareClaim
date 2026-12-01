import { cn } from '../lib/utils';

const LABELS: Record<'PENDING' | 'PROCESSING' | 'APPROVED' | 'PARTIAL' | 'DENIED', string> = {
  PENDING: 'Pending',
  PROCESSING: 'Processing',
  APPROVED: 'Approved',
  PARTIAL: 'Partial',
  DENIED: 'Denied'
};

export function StatusStamp({ status }: { status: 'PENDING' | 'PROCESSING' | 'APPROVED' | 'PARTIAL' | 'DENIED' }) {
  const isApproved = status === 'APPROVED';
  const isPartial = status === 'PARTIAL';
  const isDenied = status === 'DENIED';
  const isPending = status === 'PENDING';
  const isProcessing = status === 'PROCESSING';

  return (
    <span className={cn(
      "inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 border text-xs font-mono font-medium",
      isApproved && "border-moss/40 bg-moss/10 text-moss",
      isPartial && "border-amber/40 bg-amber/10 text-amber-ink",
      isDenied && "border-vermilion/40 bg-vermilion/10 text-vermilion",
      isPending && "border-rule text-ink-soft bg-bone",
      isProcessing && "border-pine/40 text-pine-deep bg-pine/10"
    )}>
      {isProcessing && <span className="h-1.5 w-1.5 rounded-full bg-pine animate-pulse" aria-hidden />}
      {LABELS[status]}
    </span>
  );
}
