"use client";

import { FormEvent, useState } from "react";
import { loginUser, logoutUser, registerUser } from "../lib/api";
import type { AuthUser } from "../lib/types";

interface Props {
  user: AuthUser | null;
  periodName: string;
  onAuthChange: (user: AuthUser | null) => void;
  onNotice: (msg: string, isError?: boolean) => void;
}

export default function AuthBar({ user, periodName, onAuthChange, onNotice }: Props) {
  const [mode, setMode] = useState<"closed" | "login" | "register">("closed");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [formErr, setFormErr] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormErr(null);
    setBusy(true);
    try {
      const res = mode === "login"
        ? await loginUser(username.trim(), password)
        : await registerUser(username.trim(), email.trim(), password);
      const auth: AuthUser = { username: res.username, token: res.token };
      localStorage.setItem("ecotrack_token", res.token);
      localStorage.setItem("ecotrack_user", res.username);
      onAuthChange(auth);
      onNotice(`Signed in as ${res.username}.`);
      setMode("closed");
      setPassword("");
    } catch (err) {
      setFormErr(err instanceof Error ? err.message : "Authentication failed.");
    } finally {
      setBusy(false);
    }
  };

  const handleLogout = async () => {
    if (!user) return;
    try {
      await logoutUser(user.token);
    } catch { /* clear local token regardless */ }
    localStorage.removeItem("ecotrack_token");
    localStorage.removeItem("ecotrack_user");
    onAuthChange(null);
    onNotice("Signed out.");
  };

  return (
    <header style={{ borderBottom: "1px solid var(--border)", paddingBottom: "0.9rem", marginBottom: "1rem" }}>
      <div className="toolbar">
        <div>
          <h1 style={{ margin: 0, fontSize: "1.4rem", color: "var(--accent)" }}>EcoTrack — Carbon Accounting</h1>
          <p style={{ margin: "0.2rem 0 0", color: "var(--muted)", fontSize: "0.9rem" }}>
            Auditable Scope 1, 2 &amp; 3 GHG Inventory ({periodName})
          </p>
        </div>
        <div className="row">
          {user ? (
            <>
              <span className="badge" data-testid="auth-user-badge">Signed in: {user.username}</span>
              <button type="button" className="btn btn-secondary btn-sm" onClick={handleLogout}>
                Sign Out
              </button>
            </>
          ) : (
            <>
              <button type="button" className="btn btn-sm" onClick={() => { setFormErr(null); setMode(mode === "login" ? "closed" : "login"); }}>
                Sign In
              </button>
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => { setFormErr(null); setMode(mode === "register" ? "closed" : "register"); }}>
                Create Account
              </button>
            </>
          )}
        </div>
      </div>

      {mode !== "closed" && !user && (
        <form onSubmit={handleSubmit} className="subcard" style={{ marginTop: "0.85rem" }} aria-label={mode === "login" ? "Sign In Form" : "Registration Form"}>
          <div className="toolbar" style={{ marginBottom: "0.6rem" }}>
            <strong>{mode === "login" ? "Sign In to Edit & Export" : "Create Auditor Account"}</strong>
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => setMode("closed")}>Close</button>
          </div>
          {formErr && <div className="alert-error" role="alert">{formErr}</div>}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))", gap: "0.6rem" }}>
            <label style={{ fontSize: "0.85rem" }}>
              Username
              <input className="input" type="text" required value={username} onChange={(e) => setUsername(e.target.value)} placeholder="auditor" />
            </label>
            {mode === "register" && (
              <label style={{ fontSize: "0.85rem" }}>
                Email (optional)
                <input className="input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="auditor@example.com" />
              </label>
            )}
            <label style={{ fontSize: "0.85rem" }}>
              Password
              <input className="input" type="password" required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Min 8 characters" />
            </label>
          </div>
          <div className="row" style={{ marginTop: "0.7rem" }}>
            <button type="submit" className="btn btn-sm" disabled={busy}>
              {busy ? "Submitting..." : mode === "login" ? "Submit Sign In" : "Register Account"}
            </button>
          </div>
        </form>
      )}
    </header>
  );
}
