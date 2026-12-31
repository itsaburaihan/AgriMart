"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { clearSession, getSession, Role } from "@/lib/auth";
import { getCart } from "@/lib/api";
import { showToast } from "@/lib/toast";

type Props = {
  /** "shop" = public/customer nav, "seller" = seller nav */
  variant?: "shop" | "seller";
};

export default function SiteHeader({ variant = "shop" }: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const [role, setRole] = useState<Role | null>(null);
  const [cartCount, setCartCount] = useState(0);

  const refreshCart = useCallback(() => {
    const s = getSession();
    if (!s || s.role !== "customer") {
      setCartCount(0);
      return;
    }
    getCart()
      .then((c) => setCartCount(c.items.reduce((n, i) => n + i.quantity, 0)))
      .catch(() => setCartCount(0));
  }, []);

  useEffect(() => {
    const s = getSession();
    setRole(s ? s.role : null);
    refreshCart();
    window.addEventListener("agrimart:cart", refreshCart);
    return () => window.removeEventListener("agrimart:cart", refreshCart);
  }, [refreshCart, pathname]);

  function logOut() {
    clearSession();
    showToast("Logged out successfully. See you again!");
    setRole(null);
    setCartCount(0);
    router.push("/login");
  }

  const active = (href: string) =>
    pathname === href || pathname.startsWith(href + "/") ? "active" : "";

  // A logged-in seller always gets the seller navigation, even on public
  // shop pages, so they never see the customer menu (Home / Cart / ...).
  const showSellerNav = variant === "seller" || role === "admin";

  return (
    <header className="site-header">
      <div className="bar">
        <Link href={role === "admin" ? "/seller" : "/"} className="logo">
          AgriMart
        </Link>
        <nav aria-label="Main">
          {showSellerNav ? (
            <>
              <Link href="/seller" className={active("/seller")}>
                Seller dashboard
              </Link>
              <Link href="/seller/products" className={active("/seller/products")}>
                Manage products
              </Link>
              <Link href="/seller/orders" className={active("/seller/orders")}>
                Orders
              </Link>
            </>
          ) : (
            <>
              <Link href="/" className={pathname === "/" ? "active" : ""}>
                Home
              </Link>
              <Link href="/products" className={active("/products")}>
                Products
              </Link>
              {role === "customer" && (
                <>
                  <Link href="/dashboard" className={active("/dashboard")}>
                    My dashboard
                  </Link>
                  <Link href="/orders" className={active("/orders")}>
                    My orders
                  </Link>
                  <Link href="/profile" className={active("/profile")}>
                    Profile
                  </Link>
                </>
              )}
              <Link href="/cart" className={`cart-link ${active("/cart")}`}>
                Cart
                {cartCount > 0 && <span className="cart-count">{cartCount}</span>}
              </Link>
            </>
          )}
          {role ? (
            <>
              <span className="who">
                {role === "admin" ? "Seller" : "Customer"}
              </span>
              <button type="button" onClick={logOut}>
                Log out
              </button>
            </>
          ) : (
            <>
              <Link href="/login" className={active("/login")}>
                Log in
              </Link>
              <Link href="/register" className={active("/register")}>
                Register
              </Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
