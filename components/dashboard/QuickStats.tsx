export function QuickStats({
  stats,
}: {
  stats: Array<{ label: string; value: string; tone?: "default" | "warning" | "success" }>;
}) {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
      {stats.map((stat) => (
        <div key={stat.label} className="border border-line rounded p-3 bg-bg-tertiary">
          <p className="mono-label truncate">{stat.label}</p>
          <p
            className={`font-mono text-xl font-bold tabular-nums mt-1 ${
              stat.tone === "warning"
                ? "text-state-warning"
                : stat.tone === "success"
                  ? "text-state-success"
                  : "text-fg-primary"
            }`}
          >
            {stat.value}
          </p>
        </div>
      ))}
    </div>
  );
}
