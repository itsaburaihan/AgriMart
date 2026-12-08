"use client";

import "./app.css";
import Link from "next/link";
import { ReactNode, useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { clearSession, getSession, Role } from "@/lib/auth";
import { RoleProvider } from "@/components/RoleContext";

// Every page inside the (app) folder is protected: no login = redirect to /login.
export default function AppLayout({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [role, setRole] = useState<Role | null>(null);

  useEffect(() => {
    const s = getSession();
    if (!s) router.replace("/login");
    else setRole(s.role);
  }, [router]);

  if (!role) return null;

  const links = [
    { href: "/dashboard", label: "Dashboard" },
    { href: "/products", label: "Products" },
    { href: "/orders", label: role === "admin" ? "Orders" : "My orders" },
    { href: "/profile", label: "Profile" },
  ];

  return (
    <RoleProvider value={role}>
      <div className="shell">
        <aside className="sidebar">
          <div>
            <p className="brand">AgriMart</p>
            <span className="role-tag">{role === "admin" ? "Seller" : "Customer"}</span>
          </div>
          <nav className="nav" aria-label="Main">
            {links.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                className={pathname.startsWith(l.href) ? "active" : ""}
              >
                {l.label}
              </Link>
            ))}
          </nav>
          <button
            className="logout"
            onClick={() => {
              clearSession();
              router.push("/login");
            }}
          >
            Log out
          </button>
        </aside>
        <main className="content">{children}</main>
      </div>
    </RoleProvider>
  );
}
