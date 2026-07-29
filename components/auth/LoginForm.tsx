"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { authClient } from "@/lib/auth-client";
import { Logo } from "@/components/ui/Logo";

export function LoginForm() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    const { error } = await authClient.signIn.email({ email, password });
    if (error) {
      setError(error.message || "Invalid credentials");
      setLoading(false);
      return;
    }

    router.push("/dashboard");
    router.refresh();
  };

  return (
    <>
      <div className="mb-8 text-center">
        <Logo className="text-2xl" />
        <p className="text-fg-secondary font-mono text-sm mt-1">relocation.roadmap --auth</p>
      </div>

      <div className="terminal-card p-6">
        <div className="flex items-center gap-2 mb-6 pb-4 border-b border-line">
          <div className="w-3 h-3 rounded-full bg-red-500" />
          <div className="w-3 h-3 rounded-full bg-yellow-500" />
          <div className="w-3 h-3 rounded-full bg-green-500" />
          <span className="font-mono text-fg-secondary text-xs ml-2">login.sh</span>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="email" className="font-mono text-accent text-sm block mb-1">
              $ email
            </label>
            <input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              autoComplete="email"
              className="w-full px-3 py-2"
              placeholder="you@example.com"
            />
          </div>

          <div>
            <label htmlFor="password" className="font-mono text-accent text-sm block mb-1">
              $ password
            </label>
            <input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              autoComplete="current-password"
              className="w-full px-3 py-2"
              placeholder="••••••••"
            />
          </div>

          {error && (
            <div className="font-mono text-state-danger text-sm bg-state-danger/10 border border-state-danger/20 rounded px-3 py-2">
              ✗ {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-accent text-bg-primary font-mono font-bold py-2 rounded hover:bg-accent/90 transition-colors disabled:opacity-50"
          >
            {loading ? "authenticating..." : "$ login"}
          </button>
        </form>

        <p className="text-center font-mono text-fg-secondary text-sm mt-4">
          no account?{" "}
          <Link href="/register" className="text-accent hover:underline">
            register
          </Link>
        </p>
      </div>
    </>
  );
}
