"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  CalendarClock,
  LayoutDashboard,
  Library,
  ListChecks,
  LogOut,
  MapPinned,
  Layers,
  Menu,
  Wallet,
  X,
} from "lucide-react";
import { authClient } from "@/lib/auth-client";
import { cn } from "@/lib/utils";
import type { Roadmap } from "@/lib/db/schema";
import { Logo } from "@/components/ui/Logo";
import { RoadmapSwitcher } from "@/components/roadmaps/RoadmapSwitcher";

const NAV = [
  { href: "/dashboard", label: "dashboard", icon: LayoutDashboard },
  { href: "/phases", label: "phases", icon: ListChecks },
  { href: "/finances", label: "finances", icon: Wallet },
  { href: "/deadlines", label: "deadlines", icon: CalendarClock },
  { href: "/resources", label: "resources", icon: Library },
  { href: "/spain-setup", label: "arrival setup", icon: MapPinned },
  { href: "/roadmaps", label: "roadmaps", icon: Layers },
];

export function Sidebar({
  userName,
  roadmaps,
  activeRoadmapId,
}: {
  userName: string;
  roadmaps: Roadmap[];
  activeRoadmapId: string;
}) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const router = useRouter();

  const signOut = async () => {
    await authClient.signOut();
    router.push("/login");
    router.refresh();
  };

  const nav = (
    <nav className="flex flex-col gap-1">
      {NAV.map((item) => {
        const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
        const Icon = item.icon;
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={() => setOpen(false)}
            className={cn(
              "flex items-center gap-3 px-3 py-2 rounded font-mono text-sm transition-colors",
              active
                ? "bg-accent/10 text-accent border border-accent/30"
                : "text-fg-secondary border border-transparent hover:text-fg-primary hover:bg-bg-tertiary"
            )}
          >
            <Icon size={16} aria-hidden />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );

  return (
    <>
      {/* Mobile top bar */}
      <div className="lg:hidden flex items-center gap-3 px-4 h-14 border-b border-line bg-bg-secondary sticky top-0 z-30 no-print">
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          aria-label={open ? "Close navigation" : "Open navigation"}
          className="text-fg-secondary hover:text-accent transition-colors"
        >
          {open ? <X size={20} /> : <Menu size={20} />}
        </button>
        <Logo />
        <span className="font-mono text-xs text-fg-tertiary ml-auto truncate max-w-[45%]">
          {roadmaps.find((r) => r.id === activeRoadmapId)?.name ?? ""}
        </span>
      </div>

      {open && (
        <div className="lg:hidden fixed inset-0 top-14 z-20 bg-bg-primary/95 p-4 no-print overflow-y-auto">
          <div className="mb-4">
            <RoadmapSwitcher roadmaps={roadmaps} activeId={activeRoadmapId} />
          </div>
          {nav}
          <button
            type="button"
            onClick={signOut}
            className="mt-4 flex items-center gap-3 px-3 py-2 rounded font-mono text-sm text-fg-secondary hover:text-state-danger transition-colors"
          >
            <LogOut size={16} aria-hidden /> sign out
          </button>
        </div>
      )}

      {/* Desktop sidebar */}
      <aside className="hidden lg:flex flex-col w-60 shrink-0 border-r border-line bg-bg-secondary p-4 sticky top-0 h-screen no-print">
        <Link href="/dashboard" className="block mb-3">
          <Logo className="text-xl" />
        </Link>

        <div className="mb-5">
          <RoadmapSwitcher roadmaps={roadmaps} activeId={activeRoadmapId} />
        </div>

        {nav}

        <div className="mt-auto pt-4 border-t border-line">
          <p className="font-mono text-xs text-fg-secondary truncate mb-2">{userName}</p>
          <button
            type="button"
            onClick={signOut}
            className="flex items-center gap-2 font-mono text-xs text-fg-tertiary hover:text-state-danger transition-colors"
          >
            <LogOut size={14} aria-hidden /> sign out
          </button>
        </div>
      </aside>
    </>
  );
}
