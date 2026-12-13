"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Eye, EyeOff, LockKeyhole } from "lucide-react";
import BrandLogo from "./BrandLogo";

export default function AdminLogin() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError(""); setBusy(true);
    try {
      const response = await fetch("/api/admin/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ username, password }) });
      const result = await response.json();
      if (!response.ok) { setError(result.error || "Unable to sign in. Try again."); return; }
      const requested = new URLSearchParams(window.location.search).get("next") || "/admin";
      window.location.replace(requested === "/admin" || requested.startsWith("/admin/") ? requested : "/admin");
    } catch { setError("Couldn’t reach the studio. Check your connection and try again."); }
    finally { setBusy(false); }
  }

  return <main className="login-page"><div className="login-image"/><div className="login-shade"/><BrandLogo className="login-brand"/><section className="login-card"><Link href="/" className="login-back"><ArrowLeft size={14}/> BACK TO STOREFRONT</Link><div className="login-lock"><LockKeyhole size={20}/></div><div className="eyebrow dark"><span/> PRIVATE ACCESS</div><h1>Welcome <i>back.</i></h1><p>Sign in to your Scentboss studio.</p><form onSubmit={submit}><label>USERNAME<input autoComplete="username" required value={username} onChange={e => setUsername(e.target.value)} placeholder="Your admin username"/></label><label>PASSWORD<div className="password-field"><input autoComplete="current-password" required type={showPassword ? "text" : "password"} value={password} onChange={e => setPassword(e.target.value)} placeholder="Your password"/><button type="button" aria-label={showPassword ? "Hide password" : "Show password"} onClick={() => setShowPassword(!showPassword)}>{showPassword ? <EyeOff size={16}/> : <Eye size={16}/>}</button></div></label>{error && <div className="login-error" role="alert">{error}</div>}<button className="gold-button login-submit" disabled={busy}>{busy ? "SIGNING IN…" : "SIGN IN TO YOUR STUDIO"}<ArrowRight size={15}/></button></form><div className="login-secure"><LockKeyhole size={13}/> PRIVATE, SECURE STUDIO ACCESS</div></section><div className="login-copyright">© 2026 SCENTBOSS · WORN CLOSE, REMEMBERED ALWAYS.</div></main>;
}
