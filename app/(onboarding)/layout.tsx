export default function OnboardingLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-bg-primary flex items-start sm:items-center justify-center p-4 py-8">
      <div className="w-full max-w-2xl">{children}</div>
    </div>
  );
}
