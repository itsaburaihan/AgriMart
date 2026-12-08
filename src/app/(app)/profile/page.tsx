"use client";

import { FormEvent, useState } from "react";
import Field from "@/components/Field";
import { useRole } from "@/components/RoleContext";

export default function ProfilePage() {
  const role = useRole();

  const [info, setInfo] = useState({ name: "", phone: "", address: "" });
  const [infoMsg, setInfoMsg] = useState("");

  const [pw, setPw] = useState({ current: "", next: "", confirm: "" });
  const [pwMsg, setPwMsg] = useState<{ ok: boolean; text: string } | null>(null);

  function saveInfo(e: FormEvent) {
    e.preventDefault();
    // TODO: send to FastAPI (PUT /users/me) once the backend is ready
    setInfoMsg("Profile saved.");
  }

  function changePassword(e: FormEvent) {
    e.preventDefault();
    if (!pw.current) return setPwMsg({ ok: false, text: "Enter your current password." });
    if (pw.next.length < 8) return setPwMsg({ ok: false, text: "New password needs at least 8 characters." });
    if (pw.next !== pw.confirm) return setPwMsg({ ok: false, text: "New passwords do not match." });
    // TODO: send to FastAPI (POST /auth/change-password)
    setPw({ current: "", next: "", confirm: "" });
    setPwMsg({ ok: true, text: "Password updated." });
  }

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Profile</h1>
          <p>Signed in as {role === "admin" ? "the seller (admin)" : "a customer"}.</p>
        </div>
      </div>

      <section className="panel">
        <h2>Your details</h2>
        {infoMsg && <p className="alert ok" role="status">{infoMsg}</p>}
        <form onSubmit={saveInfo}>
          <div className="form-grid">
            <Field id="name" label="Full name" autoComplete="name" value={info.name}
              onChange={(e) => setInfo({ ...info, name: e.target.value })} />
            <Field id="phone" label="Phone" type="tel" autoComplete="tel" value={info.phone}
              onChange={(e) => setInfo({ ...info, phone: e.target.value })} />
          </div>
          <Field id="address" label="Delivery address" autoComplete="street-address" value={info.address}
            onChange={(e) => setInfo({ ...info, address: e.target.value })} />
          <button className="btn inline" type="submit">Save changes</button>
        </form>
      </section>

      <section className="panel">
        <h2>Change password</h2>
        {pwMsg && <p className={`alert ${pwMsg.ok ? "ok" : "bad"}`} role="alert">{pwMsg.text}</p>}
        <form onSubmit={changePassword}>
          <div className="form-grid">
            <Field id="cur" label="Current password" type="password" autoComplete="current-password" value={pw.current}
              onChange={(e) => setPw({ ...pw, current: e.target.value })} />
            <Field id="new" label="New password" type="password" autoComplete="new-password" value={pw.next}
              onChange={(e) => setPw({ ...pw, next: e.target.value })} />
            <Field id="conf" label="Confirm new password" type="password" autoComplete="new-password" value={pw.confirm}
              onChange={(e) => setPw({ ...pw, confirm: e.target.value })} />
          </div>
          <button className="btn inline" type="submit">Update password</button>
        </form>
      </section>
    </>
  );
}
