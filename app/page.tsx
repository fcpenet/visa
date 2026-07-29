import Link from "next/link";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/session";
import { Logo } from "@/components/ui/Logo";

export default async function HomePage() {
  const session = await getSession();
  if (session?.user) redirect("/dashboard");

  return (
    <main className="min-h-screen bg-bg-primary flex items-center justify-center p-4">
      <div className="w-full max-w-2xl">
        <div className="text-center mb-10">
          <Logo className="text-3xl" />
          <p className="text-fg-secondary font-mono text-sm mt-2">
            relocation.roadmap --multi-user
          </p>
        </div>

        <div className="terminal-card p-6">
          <div className="flex items-center gap-2 mb-6 pb-4 border-b border-line">
            <div className="w-3 h-3 rounded-full bg-red-500" />
            <div className="w-3 h-3 rounded-full bg-yellow-500" />
            <div className="w-3 h-3 rounded-full bg-green-500" />
            <span className="font-mono text-fg-secondary text-xs ml-2">readme.md</span>
          </div>

          <p className="text-fg-primary font-mono text-sm leading-relaxed">
            visa generates a personalized relocation checklist, financial tracker, and
            deadline calendar for remote workers moving under Digital Nomad Visa programs.
          </p>

          <ul className="mt-5 space-y-2 font-mono text-sm text-fg-secondary">
            <li>
              <span className="text-accent">→</span> 6-phase roadmap filtered to your profile
            </li>
            <li>
              <span className="text-accent">→</span> Cash flow, budget, and savings projection
            </li>
            <li>
              <span className="text-accent">→</span> Critical deadline alerts (Modelo 149, TIE window)
            </li>
            <li>
              <span className="text-accent">→</span> Cross-device sync, phone-first
            </li>
          </ul>

          <div className="flex flex-col sm:flex-row gap-3 mt-7">
            <Link
              href="/register"
              className="flex-1 text-center bg-accent text-bg-primary font-mono font-bold py-2 rounded hover:bg-accent/90 transition-colors"
            >
              $ register
            </Link>
            <Link
              href="/login"
              className="flex-1 text-center border border-line text-fg-primary font-mono py-2 rounded hover:border-accent transition-colors"
            >
              $ login
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
}
