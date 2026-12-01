
"use client";

import { useState } from "react";
import { authClient } from "../../lib/auth-client";

export default function AuthTestPage() {
  const [email, setEmail] = useState("hajirasaadullah03@gmail.com");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setMessage("Checking login...");

    const { error } = await authClient.signIn.email({
      email,
      password,
    });

    if (error) {
      setMessage(error.message || "Login failed.");
    } else {
      setMessage("Login successful! Better Auth is working.");
    }
  }

  return (
    <main className="min-h-screen flex items-center justify-center bg-gray-950 p-6 text-white">
      <form onSubmit={handleLogin} className="w-full max-w-md space-y-4 rounded-2xl bg-gray-900 p-8">
        <h1 className="text-2xl font-bold">Better Auth Test</h1>

        <input
          className="w-full rounded-lg p-3 text-black"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />

        <input
          className="w-full rounded-lg p-3 text-black"
          type="password"
          placeholder="Enter your admin password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />

        <button className="w-full rounded-lg bg-purple-600 p-3 font-semibold">
          Test Login
        </button>

        <p>{message}</p>
      </form>
    </main>
  );
}
