"use client";

import { useEffect, useRef, useState } from "react";
import { SiteLoader } from "@/components/site-loader";

// Finishes an email-link sign-in. token_hash links post once (scanners that
// prefetch GETs can't burn them); fragment-token links hand the session to the server.
export function LpMagicConfirm({ tokenHash, type, code }: { tokenHash?: string; type?: string; code?: string }) {
  const formRef = useRef<HTMLFormElement>(null);
  const [failed, setFailed] = useState(false);
  const started = useRef(false);

  useEffect(() => {
    // Run once: the fragment is cleared below, so a second (Strict Mode) pass must not read it.
    if (started.current) return;
    started.current = true;
    if (tokenHash || code) {
      formRef.current?.requestSubmit();
      return;
    }
    const hash = new URLSearchParams(window.location.hash.slice(1));
    const accessToken = hash.get("access_token");
    const refreshToken = hash.get("refresh_token");
    window.history.replaceState(null, "", window.location.pathname);
    if (!accessToken || !refreshToken) {
      window.location.replace("/lp-login?error=expired");
      return;
    }
    fetch("/api/lp/magic/session", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ access_token: accessToken, refresh_token: refreshToken }),
    })
      .then((response) => {
        if (response.ok) window.location.replace("/lp");
        else setFailed(true);
      })
      .catch(() => setFailed(true));
  }, [tokenHash, code]);

  if (failed) {
    return (
      <div className="lp-login-form">
        <div className="lp-login-feedback">
          <p className="lp-login-error" role="alert">
            That link has expired. <a href="/lp-login">Request a new one</a>.
          </p>
        </div>
      </div>
    );
  }

  return (
    <form ref={formRef} className="lp-login-form" action="/api/lp/magic/verify" method="post">
      <input type="hidden" name="token_hash" value={tokenHash ?? ""} />
      <input type="hidden" name="type" value={type ?? "magiclink"} />
      {code ? <input type="hidden" name="code" value={code} /> : null}
      <div className="lp-login-input-row">
        <SiteLoader label="Signing in" />
        <button type="submit" className="sr-only" disabled={!tokenHash && !code}>Continue</button>
      </div>
    </form>
  );
}
