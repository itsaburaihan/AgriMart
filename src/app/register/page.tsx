"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import AuthShell from "@/components/AuthShell";
import Field from "@/components/Field";
import { ApiError, registerCustomer } from "@/lib/api";

// Registration is for CUSTOMERS only. The seller account already exists
// in the database — there is no seller registration anywhere in the UI.
type Errors = Partial<
  Record<"name" | "email" | "phone" | "address" | "password" | "confirm", string>
>;

export default function RegisterPage() {
  const router = useRouter();
  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    address: "",
    password: "",
    confirm: "",
  });
  const [errors, setErrors] = useState<Errors>({});
  const [formError, setFormError] = useState("");
  const [loading, setLoading] = useState(false);

  const set =
    (key: keyof typeof form) =>
    (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      setForm({ ...form, [key]: e.target.value });

  function validate() {
    const next: Errors = {};
    if (form.name.trim().length < 2) next.name = "Enter your full name.";
    if (!/^\S+@\S+\.\S+$/.test(form.email))
      next.email = "Enter a valid email address.";
    if (!form.phone.trim()) next.phone = "Enter your phone number.";
    if (!form.address.trim()) next.address = "Enter your delivery address.";
    if (form.password.length < 8)
      next.password = "Use at least 8 characters.";
    if (form.confirm !== form.password)
      next.confirm = "Passwords do not match.";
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
        full_name: form.name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        address: form.address.trim(),
        password: form.password,
      });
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
        Order fresh produce and track every delivery in one place.
      </p>

      {formError && <p className="alert bad" role="alert">{formError}</p>}

      <form onSubmit={onSubmit} noValidate>
        <Field
          id="name"
          label="Full name"
          autoComplete="name"
          value={form.name}
          onChange={set("name")}
          error={errors.name}
        />
        <Field
          id="email"
          label="Email"
          type="email"
          autoComplete="email"
          value={form.email}
          onChange={set("email")}
          error={errors.email}
        />
        <Field
          id="phone"
          label="Phone"
          type="tel"
          autoComplete="tel"
          value={form.phone}
          onChange={set("phone")}
          error={errors.phone}
        />
        <div className="field">
          <label htmlFor="address">Delivery address</label>
          <textarea
            id="address"
            rows={2}
            autoComplete="street-address"
            aria-invalid={!!errors.address}
            aria-describedby={errors.address ? "address-error" : undefined}
            value={form.address}
            onChange={set("address")}
          />
          {errors.address && (
            <p className="field-error" id="address-error">
              {errors.address}
            </p>
          )}
        </div>
        <Field
          id="password"
          label="Password"
          type="password"
          autoComplete="new-password"
          value={form.password}
          onChange={set("password")}
          error={errors.password}
        />
        <Field
          id="confirm"
          label="Confirm password"
          type="password"
          autoComplete="new-password"
          value={form.confirm}
          onChange={set("confirm")}
          error={errors.confirm}
        />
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
