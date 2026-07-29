import { cn } from "@/lib/utils";

export function Logo({ className }: { className?: string }) {
  return (
    <span className={cn("font-mono text-accent font-bold", className)}>
      visa<span className="animate-blink">_</span>
    </span>
  );
}
