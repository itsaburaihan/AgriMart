import { ReactNode } from "react";

export default function AuthShell({ children }: { children: ReactNode }) {
  return (
    <main className="auth">
      <aside className="auth-aside" aria-hidden="true">
        <div className="sun" />
        <div className="aside-copy">
          <p className="brand">AgriMart</p>
          <p className="tagline">
            Grain, produce and farm supplies, sold directly by one trusted
            seller.
          </p>
        </div>
      </aside>
      <section className="auth-main">
        <div className="auth-card">{children}</div>
      </section>
    </main>
  );
}
