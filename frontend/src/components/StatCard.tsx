type DeltaBadge = { text: string; positive: boolean | null };

/**
 * One figure in a stat band: the number first, its label underneath.
 * `size="lg"` is for the four headline figures, `"sm"` for the supporting ones.
 */
export default function StatCard({
  label,
  value,
  hint,
  delta,
  size = "lg",
}: {
  label: string;
  value: string;
  hint?: string;
  delta?: DeltaBadge;
  size?: "lg" | "sm";
}) {
  return (
    <div className="min-w-0">
      <div className={`wide font-bold text-ink ${size === "lg" ? "text-[1.75rem] sm:text-[2.125rem]" : "text-lg sm:text-xl"} leading-tight`}>
        {value}
      </div>
      <div className="mt-1 text-sm font-medium text-ink">{label}</div>
      {delta && (
        <div
          className={`text-xs font-semibold ${
            delta.positive === null ? "text-graphite" : delta.positive ? "text-positive" : "text-negative"
          }`}
        >
          {delta.text}
        </div>
      )}
      {hint && <div className="mt-0.5 text-xs text-graphite">{hint}</div>}
    </div>
  );
}

export function Skeleton({ className = "" }: { className?: string }) {
  return <div className={`animate-pulse rounded-lg bg-rule-soft ${className}`} />;
}

export function ErrorBox({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div
      role="alert"
      className="flex items-center justify-between gap-4 rounded-lg border border-tally/40 bg-tally-soft p-4 text-sm text-ink"
    >
      <span>{message}</span>
      {onRetry && (
        <button className="btn btn-ghost" onClick={onRetry}>
          Try again
        </button>
      )}
    </div>
  );
}
