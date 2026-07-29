import { redirect } from "next/navigation";
import { requireUser } from "@/lib/session";
import { Sidebar } from "@/components/dashboard/Sidebar";

export const dynamic = "force-dynamic";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const auth = await requireUser();
  if (!auth) redirect("/login");
  // Authoritative check — the middleware cookie is only a fast path.
  if (!auth.settings?.onboardingCompleted) redirect("/onboarding");

  const { settings, user } = auth;
  const journey = `${settings.originCountry} → ${settings.destinationCountry} · ${settings.visaType}`;

  return (
    <div className="min-h-screen bg-bg-primary lg:flex">
      <Sidebar userName={user.name || user.email} journey={journey} />
      <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8">{children}</main>
    </div>
  );
}
