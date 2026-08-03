import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Plus } from "lucide-react";
import { requireUser } from "@/lib/session";
import { canCreateRoadmap, PLANNED_FREE_ROADMAP_LIMIT } from "@/lib/entitlements";
import { RoadmapList } from "@/components/roadmaps/RoadmapList";

export const metadata: Metadata = { title: "roadmaps — visa" };
export const dynamic = "force-dynamic";

export default async function RoadmapsPage() {
  const auth = await requireUser();
  if (!auth) redirect("/login");
  if (!auth.roadmap) redirect("/onboarding");

  const allowance = await canCreateRoadmap(auth.user.id);

  return (
    <div className="space-y-6 max-w-3xl">
      <header className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <h1 className="font-mono text-xl text-fg-primary mb-1">
            roadmaps<span className="animate-blink text-accent">_</span>
          </h1>
          <p className="font-mono text-sm text-fg-secondary">
            {auth.roadmaps.length} roadmap{auth.roadmaps.length === 1 ? "" : "s"} · each with
            its own tasks, money and dates
          </p>
        </div>

        {allowance.allowed && (
          <Link
            href="/roadmaps/new"
            className="no-print flex items-center gap-2 bg-accent text-bg-primary font-mono text-sm font-bold px-4 py-2 rounded hover:bg-accent/90 transition-colors"
          >
            <Plus size={15} aria-hidden />
            new roadmap
          </Link>
        )}
      </header>

      <RoadmapList
        roadmaps={auth.roadmaps}
        activeId={auth.roadmap.id}
        allowance={allowance}
      />

      <p className="font-mono text-xs text-fg-tertiary border-t border-line pt-4">
        Roadmaps are fully independent — switching changes every page: tasks, cash flow,
        deposits, obligations, deadlines. Unlimited on the current plan; the free tier is
        expected to include {PLANNED_FREE_ROADMAP_LIMIT} once billing exists.
      </p>
    </div>
  );
}
