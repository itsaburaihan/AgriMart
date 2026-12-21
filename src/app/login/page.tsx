"use client";

import Link from "next/link";
import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import AuthShell from "@/components/AuthShell";
import Field from "@/components/Field";
import { ApiError, login as apiLogin } from "@/lib/api";
import { homeFor, saveSession } from "@/lib/auth";
import { showToast } from "@/lib/toast";

// One login page for customers AND the seller. The role comes from the API.
export default function LoginPage() {
  const router = useRouter();
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<{ identifier?: string; password?: string }>({});
  const [formError, setFormError] = useState("");
  const [notice, setNotice] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("registered")) {
      setNotice("Account created. Log in to continue.");
    }
  }, []);

  function validate() {
    const next: typeof errors = {};
    if (!/^\S+@\S+\.\S+$/.test(identifier.trim()) && !/^01[3-9]\d{8}$/.test(identifier.trim()))
      next.identifier = "Enter a valid email or an 11-digit phone number (01XXXXXXXXX).";
    if (!password) next.password = "Enter your password.";
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setFormError("");
    if (!validate()) return;

    setLoading(true);
    try {
      const data = await apiLogin({ identifier: identifier.trim(), password });
      saveSession(data.access_token, data.role);
      showToast("Login successful. Welcome back!");
      router.push(homeFor(data.role));
    } catch (err) {
      setFormError(err instanceof ApiError ? err.message : "Login failed.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthShell>
      <h1>Log in</h1>
      <p className="sub">Welcome back. Pick up where you left off.</p>

      {notice && <p className="alert ok" role="status">{notice}</p>}
      {formError && <p className="alert bad" role="alert">{formError}</p>}

      <form onSubmit={onSubmit} noValidate>
        <Field
          id="identifier"
          label="Email or Phone"
          autoComplete="username"
          placeholder="you@example.com or 01XXXXXXXXX"
          value={identifier}
          onChange={(e) => setIdentifier(e.target.value)}
          error={errors.identifier}
        />
        <Field
          id="password"
          label="Password"
          type={showPassword ? "text" : "password"}
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          error={errors.password}
        />
        <label className="check">
          <input
            type="checkbox"
            checked={showPassword}
            onChange={(e) => setShowPassword(e.target.checked)}
          />
          Show password
        </label>
        <button className="btn" type="submit" disabled={loading}>
          {loading ? "Logging in..." : "Log in"}
        </button>
      </form>

      <p className="switch">
        New to AgriMart? <Link href="/register">Create an account</Link>
      </p>
    </AuthShell>
  );
}
