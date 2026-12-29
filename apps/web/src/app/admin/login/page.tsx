"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Eye, EyeOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/context/auth-context";
import { api } from "@/lib/api";
import { sanitizeRedirect } from "@/lib/utils";

const ADMIN_DEFAULT_REDIRECT = "/organisation/admin";

export default function AdminLoginPage() {
  const router = useRouter();
  const { user, loading: authLoading, setUser } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (authLoading || user?.role !== "admin") return;
    const requestedNext = new URLSearchParams(window.location.search).get("next");
    const next = sanitizeRedirect(requestedNext) || ADMIN_DEFAULT_REDIRECT;
    router.replace(next);
  }, [authLoading, user, router]);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const res = await api.adminLogin({ email, password });
      setUser(res.user);

      const requestedNext = new URLSearchParams(window.location.search).get("next");
      const next = sanitizeRedirect(requestedNext) || ADMIN_DEFAULT_REDIRECT;
      router.push(next);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Invalid credentials");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-[85vh] bg-transparent py-10 px-4 sm:px-6 lg:px-8 flex items-center justify-center">
      <div className="max-w-sm w-full bg-white rounded-3xl border border-[#BAE6FD] p-7 sm:p-8 shadow-[0_4px_24px_rgba(3,105,161,0.08)]">
        {error && (
          <div
            id="admin-login-error"
            role="alert"
            aria-live="assertive"
            className="mb-4 p-3 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-[#991B1B] text-xs font-medium"
          >
            {error}
          </div>
        )}

        <form method="post" aria-label="Admin login" onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label
              htmlFor="admin-login-email"
              className="block text-xs font-semibold text-[#0F2A43]"
            >
              Email
            </label>
            <Input
              id="admin-login-email"
              name="email"
              type="email"
              required
              autoComplete="username"
              autoCorrect="off"
              autoCapitalize="none"
              spellCheck={false}
              enterKeyHint="next"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (error) setError(null);
              }}
              aria-invalid={error ? true : undefined}
              aria-describedby={error ? "admin-login-error" : undefined}
              className="min-h-12"
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="admin-login-password"
              className="block text-xs font-semibold text-[#0F2A43]"
            >
              Password
            </label>
            <div className="relative">
              <Input
                id="admin-login-password"
                name="password"
                type={showPassword ? "text" : "password"}
                required
                autoComplete="current-password"
                enterKeyHint="done"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (error) setError(null);
                }}
                aria-invalid={error ? true : undefined}
                aria-describedby={error ? "admin-login-error" : undefined}
                className="pr-12 min-h-12"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-pressed={showPassword}
                aria-label={showPassword ? "Hide password" : "Show password"}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-[#64748B] hover:text-[#0F2A43] p-2 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0369A1]"
              >
                {showPassword ? (
                  <EyeOff className="w-4 h-4" aria-hidden="true" />
                ) : (
                  <Eye className="w-4 h-4" aria-hidden="true" />
                )}
              </button>
            </div>
          </div>

          <Button
            type="submit"
            disabled={loading}
            className="w-full min-h-12 text-sm font-semibold bg-[#0C4A6E] hover:bg-[#075985]"
          >
            {loading ? "Logging in..." : "Log in"}
          </Button>
        </form>
      </div>
    </div>
  );
}
