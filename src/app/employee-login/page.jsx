"use client";
import React, { useState } from "react";
import Link from "next/link";
import axios from "axios";

export default function EmployeeLoginPage() {
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    if (!identifier.trim() || !password) {
      setError("Please enter your Email / Employee ID and password.");
      return;
    }

    try {
      setLoading(true);
      const res = await axios.post("/api/auth/employee/login", {
        identifier: identifier.trim(),
        password,
      });
      if (res.data?.success) {
        window.location.href = "/employee/dashboard";
      } else {
        setError(res.data?.error || "Login failed.");
      }
    } catch (err) {
      setError(err.response?.data?.error || "Invalid credentials.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="min-h-screen bg-[#0a0a0f] flex flex-col justify-center items-center px-4 text-gray-100">
      <div className="w-full max-w-md bg-[#111827] border border-gray-800 rounded-2xl shadow-2xl p-8 space-y-6">
        <div className="text-center space-y-1">
          <p className="text-xs uppercase tracking-widest text-emerald-400 font-semibold">
            Blueprint Buildcon CRM
          </p>
          <h1 className="text-2xl font-bold text-white">Employee Login</h1>
          <p className="text-xs text-gray-400">
            Sign in with your assigned Employee ID or Email
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-gray-300 mb-1.5">
              Employee ID or Email
            </label>
            <input
              type="text"
              required
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              placeholder="EMP-001 or name@company.com"
              className="w-full rounded-xl bg-[#0b1220] border border-gray-700 px-3.5 py-2.5 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-300 mb-1.5">
              Password
            </label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter password"
              className="w-full rounded-xl bg-[#0b1220] border border-gray-700 px-3.5 py-2.5 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
            />
          </div>

          {error && (
            <div className="rounded-xl bg-red-950/60 border border-red-500/40 px-3.5 py-2.5 text-xs text-red-300">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="cursor-pointer w-full py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-500 hover:from-emerald-500 hover:to-teal-400 text-white text-sm font-semibold shadow-lg transition disabled:opacity-50"
          >
            {loading ? "Signing in..." : "Sign In"}
          </button>
        </form>

        <div className="pt-4 border-t border-gray-800 flex items-center justify-between text-xs text-gray-400">
          <span>Admin account?</span>
          <Link href="/login" className="text-emerald-400 hover:underline font-medium">
            Admin Login →
          </Link>
        </div>
      </div>
    </section>
  );
}
