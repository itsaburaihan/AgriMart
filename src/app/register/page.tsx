"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import AuthShell from "@/components/AuthShell";
import Field from "@/components/Field";
import { ApiError, registerCustomer } from "@/lib/api";
import { showToast } from "@/lib/toast";

// Simple registration for CUSTOMERS only: one identifier box (email OR
// 11-digit Bangladeshi phone number) + password. Full name and delivery
// address are added later in profile settings. The seller account
// already exists in the database — no seller registration in the UI.
type Errors = Partial<Record<"identifier" | "password", string>>;

export function isValidIdentifier(value: string) {
  const v = value.trim();
  return /^\S+@\S+\.\S+$/.test(v) || /^01[3-9]\d{8}$/.test(v);
}

export default function RegisterPage() {
  const router = useRouter();
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<Errors>({});
  const [formError, setFormError] = useState("");
  const [loading, setLoading] = useState(false);

  function validate() {
    const next: Errors = {};
    if (!isValidIdentifier(identifier))
      next.identifier =
        "Enter a valid email or an 11-digit phone number (01XXXXXXXXX).";
    if (password.length < 8) next.password = "Use at least 8 characters.";
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setFormError("");
    if (!validate()) return;

    setLoading(true);
    try {
      await registerCustomer({
        identifier: identifier.trim(),
        password,
      });
      showToast("Account created successfully. Please log in.");
      router.push("/login?registered=1");
    } catch (err) {
      setFormError(err instanceof ApiError ? err.message : "Sign up failed.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthShell>
      <h1>Create your account</h1>
      <p className="sub">
        Sign up with your email or phone number. You can add your name and
        delivery address later in profile settings.
      </p>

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
          autoComplete="new-password"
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
          {loading ? "Creating account..." : "Create account"}
        </button>
      </form>

      <p className="switch">
        Already registered? <Link href="/login">Log in</Link>
      </p>
    </AuthShell>
  );
}
