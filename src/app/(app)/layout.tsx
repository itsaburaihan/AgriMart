import { ReactNode } from "react";
import RequireAuth from "@/components/RequireAuth";
import SiteFooter from "@/components/SiteFooter";
import SiteHeader from "@/components/SiteHeader";

// Customer pages: login required, sellers are sent to their own dashboard.
export default function AppLayout({ children }: { children: ReactNode }) {
  return (
    <RequireAuth roles={["customer"]} wrongRoleTo="/seller">
      <SiteHeader />
      <main className="wrap">{children}</main>
      <SiteFooter />
    </RequireAuth>
  );
}
