"use client";

import { FormEvent, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";

export default function LoginPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (loading) return;
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.error || "Unable to sign in. Please try again.");
        return;
      }
      const next = searchParams.get("next");
      router.replace(next && next.startsWith("/") && !next.startsWith("//") ? next : "/");
      router.refresh();
    } catch {
      setError("Connection problem. Check your internet connection and try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="login-screen">
      <div className="login-atmosphere" aria-hidden="true">
        <div className="login-orbit login-orbit-one" />
        <div className="login-orbit login-orbit-two" />
        <div className="login-grid" />
      </div>

      <header className="login-topline">
        <a className="login-brand" href="/login" aria-label="FARAQA sign in">
          <span className="login-brandmark">F</span>
          <span><strong>FARAQA</strong><small>CYBER OPERATIONS</small></span>
        </a>
        <span className="login-classification"><i /> PRIVATE WORKSPACE</span>
      </header>

      <section className="login-layout">
        <div className="login-story">
          <div className="login-kicker"><span /> OPERATIONS ACCESS GATEWAY</div>
          <h1>Clarity in every<br /><em>shift.</em> Control in<br />every response.</h1>
          <p className="login-story-copy">
            Your secure workspace for cyber-monitoring duty rosters, workforce coordination,
            and operational readiness.
          </p>
          <div className="login-feature-list">
            <div><span className="login-feature-icon">01</span><span><b>Precision scheduling</b><small>Balanced day and night coverage.</small></span></div>
            <div><span className="login-feature-icon">02</span><span><b>Recovery-aware planning</b><small>Staffing rules built into every roster.</small></span></div>
            <div><span className="login-feature-icon">03</span><span><b>Controlled access</b><small>One authorized account. No public registration.</small></span></div>
          </div>
          <div className="login-story-foot"><span className="login-pulse" /> SYSTEM ACCESS RESTRICTED TO AUTHORIZED PERSONNEL</div>
        </div>

        <div className="login-card-wrap">
          <div className="login-card">
            <div className="login-card-top">
              <div className="login-lock-icon" aria-hidden="true">
                <svg viewBox="0 0 24 24" fill="none"><path d="M7 10V7a5 5 0 0 1 10 0v3" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round"/><rect x="4" y="10" width="16" height="11" rx="2.5" stroke="currentColor" strokeWidth="1.7"/><path d="M12 14v3" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round"/></svg>
              </div>
              <span className="login-secure-label">SECURE SIGN IN</span>
            </div>
            <h2>Welcome back.</h2>
            <p className="login-card-subtitle">Enter your authorized credentials to continue.</p>

            <form className="login-form" onSubmit={handleSubmit}>
              <label htmlFor="faraqa-username">Username</label>
              <div className="login-input-wrap">
                <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="3.5"/><path d="M5 20c.5-3.5 3-5.5 7-5.5s6.5 2 7 5.5"/></svg>
                <input
                  id="faraqa-username"
                  name="username"
                  type="text"
                  autoComplete="username"
                  placeholder="Enter your username"
                  value={username}
                  onChange={(event) => setUsername(event.target.value)}
                  required
                  autoFocus
                />
              </div>

              <div className="login-password-heading"><label htmlFor="faraqa-password">Password</label></div>
              <div className="login-input-wrap">
                <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4.5" y="10" width="15" height="10" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/></svg>
                <input
                  id="faraqa-password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  placeholder="Enter your password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  required
                />
                <button className="login-show-password" type="button" onClick={() => setShowPassword((value) => !value)} aria-label={showPassword ? "Hide password" : "Show password"}>
                  {showPassword ? "HIDE" : "SHOW"}
                </button>
              </div>

              {error && <div className="login-error" role="alert"><span>!</span>{error}</div>}

              <button className="login-submit" type="submit" disabled={loading || !username.trim() || !password}>
                {loading ? <><span className="login-spinner" /> Verifying access…</> : <>Sign in to FARAQA <span aria-hidden="true">→</span></>}
              </button>
            </form>

            <div className="login-divider"><span /> <small>AUTHORIZED ACCESS ONLY</small> <span /></div>
            <div className="login-security-note">
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3 5 6v5c0 4.7 2.8 8 7 10 4.2-2 7-5.3 7-10V6l-7-3Z"/><path d="m9 12 2 2 4-4"/></svg>
              <span>Your session is encrypted and automatically expires after 12 hours.</span>
            </div>
          </div>
          <p className="login-no-account">Access is provisioned by the system administrator. <b>Registration is disabled.</b></p>
        </div>
      </section>

      <footer className="login-footer">
        <span>© {new Date().getFullYear()} FARAQA · CYBER MONITORING OPERATIONS</span>
        <span>SECURE WORKSPACE <i /> SINGLE-USER ACCESS</span>
      </footer>
    </main>
  );
}
