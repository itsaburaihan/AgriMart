"use client";

import { FormEvent, useEffect, useState } from "react";
import Field from "@/components/Field";
import {
  ApiError,
  changePassword,
  getMe,
  updateMe,
  User,
} from "@/lib/api";

// Profile: real data from GET /auth/me, saved via PUT /users/me,
// password changed via POST /auth/change-password.
export default function ProfilePage() {
  const [user, setUser] = useState<User | null>(null);
  const [info, setInfo] = useState({ name: "", phone: "", address: "" });
  const [infoMsg, setInfoMsg] = useState("");
  const [infoError, setInfoError] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [pw, setPw] = useState({ current: "", next: "", confirm: "" });
  const [pwMsg, setPwMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pwSaving, setPwSaving] = useState(false);

  useEffect(() => {
    getMe()
      .then((u) => {
        setUser(u);
        setInfo({
          name: u.name ?? "",
          phone: u.phone ?? "",
          address: u.address ?? "",
        });
      })
      .catch((err) =>
        setInfoError(err instanceof ApiError ? err.message : "Could not load your profile.")
      )
      .finally(() => setLoading(false));
  }, []);

  async function saveInfo(e: FormEvent) {
    e.preventDefault();
    setInfoMsg("");
    setInfoError("");
    if (info.name.trim().length < 2) return setInfoError("Enter your full name.");
    setSaving(true);
    try {
      const u = await updateMe({
        name: info.name.trim(),
        phone: info.phone.trim(),
        address: info.address.trim(),
      });
      setUser(u);
      setInfoMsg("Profile saved.");
    } catch (err) {
      setInfoError(err instanceof ApiError ? err.message : "Could not save your profile.");
    } finally {
      setSaving(false);
    }
  }

  async function onChangePassword(e: FormEvent) {
    e.preventDefault();
    if (!pw.current) return setPwMsg({ ok: false, text: "Enter your current password." });
    if (pw.next.length < 8)
      return setPwMsg({ ok: false, text: "New password needs at least 8 characters." });
    if (pw.next !== pw.confirm)
      return setPwMsg({ ok: false, text: "New passwords do not match." });
    setPwSaving(true);
    try {
      await changePassword({ current_password: pw.current, new_password: pw.next });
      setPw({ current: "", next: "", confirm: "" });
      setPwMsg({ ok: true, text: "Password updated." });
    } catch (err) {
      setPwMsg({
        ok: false,
        text: err instanceof ApiError ? err.message : "Could not change the password.",
      });
    } finally {
      setPwSaving(false);
    }
  }

  if (loading) return <p className="empty">Loading your profile...</p>;

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Profile</h1>
          <p>
            Signed in as {user?.email ?? user?.phone} ({user?.role === "admin" ? "seller" : "customer"}).
          </p>
        </div>
      </div>

      <section className="panel">
        <h2>Your details</h2>
        {infoMsg && <p className="alert ok" role="status">{infoMsg}</p>}
        {infoError && <p className="alert bad" role="alert">{infoError}</p>}
        <form onSubmit={saveInfo}>
          <div className="form-grid">
            <Field
              id="name"
              label="Full name"
              autoComplete="name"
              value={info.name}
              onChange={(e) => setInfo({ ...info, name: e.target.value })}
            />
            <Field
              id="phone"
              label="Phone"
              type="tel"
              autoComplete="tel"
              value={info.phone}
              onChange={(e) => setInfo({ ...info, phone: e.target.value })}
            />
          </div>
          <div className="field">
            <label htmlFor="address">Delivery address</label>
            <textarea
              id="address"
              rows={2}
              autoComplete="street-address"
              value={info.address}
              onChange={(e) => setInfo({ ...info, address: e.target.value })}
            />
          </div>
          <button className="btn inline" type="submit" disabled={saving}>
            {saving ? "Saving..." : "Save changes"}
          </button>
        </form>
      </section>

      <section className="panel">
        <h2>Change password</h2>
        {pwMsg && (
          <p className={`alert ${pwMsg.ok ? "ok" : "bad"}`} role="alert">
            {pwMsg.text}
          </p>
        )}
        <form onSubmit={onChangePassword}>
          <div className="form-grid">
            <Field
              id="cur"
              label="Current password"
              type="password"
              autoComplete="current-password"
              value={pw.current}
              onChange={(e) => setPw({ ...pw, current: e.target.value })}
            />
            <Field
              id="new"
              label="New password"
              type="password"
              autoComplete="new-password"
              value={pw.next}
              onChange={(e) => setPw({ ...pw, next: e.target.value })}
            />
            <Field
              id="conf"
              label="Confirm new password"
              type="password"
              autoComplete="new-password"
              value={pw.confirm}
              onChange={(e) => setPw({ ...pw, confirm: e.target.value })}
            />
          </div>
          <button className="btn inline" type="submit" disabled={pwSaving}>
            {pwSaving ? "Updating..." : "Update password"}
          </button>
        </form>
      </section>
    </>
  );
}
