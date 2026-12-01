
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { authClient } from "../../lib/auth-client";

export default function AdminLogin() {
  const [email, setEmail] = useState("hajirasaadullah03@gmail.com");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const router = useRouter();

  async function handleLogin(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      const { error } = await authClient.signIn.email({
        email,
        password,
      });

      if (error) {
        setError(error.message || "Login failed.");
        return;
      }

      router.push("/admin/dashboard");
      router.refresh();
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen flex items-center justify-center bg-[#101827] p-6">
      <form
        onSubmit={handleLogin}
        className="w-full max-w-md rounded-3xl border border-white/10 bg-white/5 p-8 shadow-2xl"
      >
        <div className="mb-7 text-center">
          <div className="mb-3 text-4xl">🌿</div>
          <h1 className="text-3xl font-bold text-white">
            Admin Login
          </h1>
          <p className="mt-2 text-sm text-gray-400">
            Sign in to manage your portfolio
          </p>
        </div>

        <label className="mb-2 block text-sm text-gray-300">
          Admin Email
        </label>

        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="Enter your admin email"
          autoComplete="username"
          required
          className="mb-5 w-full rounded-xl border border-white/15 bg-black/20 p-4 text-white outline-none focus:border-emerald-400"
        />

        <label className="mb-2 block text-sm text-gray-300">
          Admin Password
        </label>

        <div className="relative">
          <input
            type={showPassword ? "text" : "password"}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Enter your admin password"
            autoComplete="current-password"
            required
            className="w-full rounded-xl border border-white/15 bg-black/20 p-4 pr-20 text-white outline-none focus:border-emerald-400"
          />

          <button
            type="button"
            onClick={() => setShowPassword((value) => !value)}
            className="absolute right-4 top-1/2 -translate-y-1/2 text-sm text-gray-400 hover:text-white"
          >
            {showPassword ? "Hide" : "Show"}
          </button>
        </div>

        {error && (
          <p className="mt-3 text-sm text-red-400">{error}</p>
        )}

        <button
          type="submit"
          disabled={loading}
          className="mt-6 w-full rounded-xl bg-emerald-500 p-4 font-semibold text-white transition hover:bg-emerald-600 disabled:opacity-50"
        >
          {loading ? "Signing in..." : "Login to Dashboard"}
        </button>

        <button
          type="button"
          onClick={() => router.push("/")}
          className="mt-4 w-full text-sm text-gray-400 hover:text-white"
        >
          ← Back to Portfolio
        </button>
      </form>
    </main>
  );
}
