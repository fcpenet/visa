import { cn } from "@/lib/utils";

export function TerminalCard({
  title,
  children,
  className,
  action,
}: {
  title: string;
  children: React.ReactNode;
  className?: string;
  action?: React.ReactNode;
}) {
  return (
    <section className={cn("terminal-card", className)}>
      <header className="flex items-center gap-2 px-4 py-3 border-b border-line">
        <div className="w-3 h-3 rounded-full bg-red-500" />
        <div className="w-3 h-3 rounded-full bg-yellow-500" />
        <div className="w-3 h-3 rounded-full bg-green-500" />
        <span className="font-mono text-fg-secondary text-xs ml-2 truncate">{title}</span>
        {action && <div className="ml-auto no-print">{action}</div>}
      </header>
      <div className="p-4">{children}</div>
    </section>
  );
}
