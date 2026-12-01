"use client";

// Temporary page that shows role-based access (authorization).
// It will be replaced by the real storefront in a later step.
import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { clearSession, getSession, Role } from "@/lib/auth";

export default function Home() {
  const router = useRouter();
  const [role, setRole] = useState<Role | null>(null);

  useEffect(() => {
    const s = getSession();
    if (!s) router.replace("/login"); // not logged in -> login page
    else setRole(s.role);
  }, [router]);

  if (!role) return null;

  return (
    <main className="auth-main" style={{ minHeight: "100vh" }}>
      <div className="auth-card">
        <h1>{role === "admin" ? "Seller dashboard" : "Welcome to AgriMart"}</h1>
        <p className="sub">
          You are logged in as <strong>{role}</strong>.{" "}
          {role === "admin"
            ? "Only the seller can manage products and orders."
            : "Browse products and place orders."}
        </p>
        <button
          className="btn"
          onClick={() => {
            clearSession();
            router.push("/login");
          }}
        >
          Log out
        </button>
        <p className="switch"><Link href="/login">Back to login</Link></p>
      </div>
    </main>
  );
}
