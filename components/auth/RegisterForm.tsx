"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { authClient } from "@/lib/auth-client";
import { Logo } from "@/components/ui/Logo";

export function RegisterForm() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (password.length < 8) {
      setError("Password must be at least 8 characters");
      return;
    }

    setLoading(true);
    setError("");

    const { error } = await authClient.signUp.email({ name, email, password });
    if (error) {
      setError(error.message || "Registration failed");
      setLoading(false);
      return;
    }

    router.push("/onboarding");
    router.refresh();
  };

  return (
    <>
      <div className="mb-8 text-center">
        <Logo className="text-2xl" />
        <p className="text-fg-secondary font-mono text-sm mt-1">relocation.roadmap --signup</p>
      </div>

      <div className="terminal-card p-6">
        <div className="flex items-center gap-2 mb-6 pb-4 border-b border-line">
          <div className="w-3 h-3 rounded-full bg-red-500" />
          <div className="w-3 h-3 rounded-full bg-yellow-500" />
          <div className="w-3 h-3 rounded-full bg-green-500" />
          <span className="font-mono text-fg-secondary text-xs ml-2">register.sh</span>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="name" className="font-mono text-accent text-sm block mb-1">
              $ name
            </label>
            <input
              id="name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              autoComplete="name"
              className="w-full px-3 py-2"
              placeholder="Your name"
            />
          </div>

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
              minLength={8}
              autoComplete="new-password"
              className="w-full px-3 py-2"
              placeholder="min 8 characters"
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
            {loading ? "creating account..." : "$ register"}
          </button>
        </form>

        <p className="text-center font-mono text-fg-secondary text-sm mt-4">
          already registered?{" "}
          <Link href="/login" className="text-accent hover:underline">
            login
          </Link>
        </p>
      </div>
    </>
  );
}
