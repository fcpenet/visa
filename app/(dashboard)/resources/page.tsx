import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ExternalLink } from "lucide-react";
import { requireUser } from "@/lib/session";
import { filterResources } from "@/lib/resources";
import { TerminalCard } from "@/components/ui/TerminalCard";

export const metadata: Metadata = { title: "resources — visa" };
export const dynamic = "force-dynamic";

export default async function ResourcesPage() {
  const auth = await requireUser();
  if (!auth?.roadmap) redirect("/onboarding");
  const settings = auth.roadmap;

  const categories = filterResources({
    originCountry: settings.originCountry,
    destinationCountry: settings.destinationCountry,
    hasPets: settings.hasPets,
    applicantType: settings.applicantType,
  });

  return (
    <div className="space-y-6 max-w-4xl">
      <header>
        <h1 className="font-mono text-xl text-fg-primary mb-1">
          resources<span className="animate-blink text-accent">_</span>
        </h1>
        <p className="font-mono text-sm text-fg-secondary">
          filtered for {settings.originCountry} → {settings.destinationCountry}
        </p>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {categories.map((category) => (
          <TerminalCard key={category.id} title={`${category.id}.md`}>
            <h2 className="font-mono text-sm text-accent mb-3">{category.title}</h2>
            <ul className="divide-y divide-line">
              {category.items.map((item) => (
                <li key={item.label} className="py-2.5">
                  <a
                    href={item.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-mono text-sm text-fg-primary hover:text-accent transition-colors inline-flex items-center gap-1.5"
                  >
                    {item.label}
                    <ExternalLink size={12} aria-hidden />
                  </a>
                  {item.note && (
                    <p className="font-mono text-xs text-fg-tertiary mt-0.5">{item.note}</p>
                  )}
                </li>
              ))}
            </ul>
          </TerminalCard>
        ))}
      </div>
    </div>
  );
}
