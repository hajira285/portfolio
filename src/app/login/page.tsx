
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { authClient } from "../../lib/auth-client";

export default function LoginPage() {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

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

      router.push("/");
      router.refresh();
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen flex items-center justify-center bg-[#1c1427] p-6">
      <form
        onSubmit={handleLogin}
        className="w-full max-w-md rounded-3xl border border-white/10 bg-[#2b1e39] p-8 shadow-2xl"
      >
        <div className="mb-7 text-center">
          <div className="mb-3 text-4xl">🌿</div>
          <h1 className="text-3xl font-bold text-white">Welcome Back</h1>
          <p className="mt-2 text-sm text-purple-200">
            Log in to favourite projects and join the conversation.
          </p>
        </div>

        <label className="mb-2 block text-sm text-purple-100">
          Email Address
        </label>
        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="Enter your email"
          autoComplete="email"
          required
          className="mb-5 w-full rounded-xl bg-white p-4 text-gray-900 outline-none"
        />

        <label className="mb-2 block text-sm text-purple-100">
          Password
        </label>
        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Enter your password"
          autoComplete="current-password"
          required
          className="w-full rounded-xl bg-white p-4 text-gray-900 outline-none"
        />

        {error && (
          <p className="mt-3 text-sm text-red-300">{error}</p>
        )}

        <button
          type="submit"
          disabled={loading}
          className="mt-6 w-full rounded-xl bg-purple-500 p-4 font-semibold text-white hover:bg-purple-600 disabled:opacity-50"
        >
          {loading ? "Logging in..." : "Log In"}
        </button>

        <p className="mt-5 text-center text-sm text-purple-200">
          New here?{" "}
          <a href="/signup" className="font-semibold text-white underline">
            Create an account
          </a>
        </p>

        <button
          type="button"
          onClick={() => router.push("/")}
          className="mt-5 w-full text-sm text-purple-200 hover:text-white"
        >
          ← Back to Portfolio
        </button>
      </form>
    </main>
  );
}
