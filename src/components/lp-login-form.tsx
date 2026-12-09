"use client";

import { useState, useSyncExternalStore, type FormEvent } from "react";
import { flushSync } from "react-dom";
import { UIIcon } from "@/components/icons";
import { SiteLoader } from "@/components/site-loader";

const SENT_TO_KEY = "lp-login-sent-to";

function subscribeNoop() {
  return () => {};
}
function readSavedSentTo() {
  try {
    return sessionStorage.getItem(SENT_TO_KEY) ?? "";
  } catch {
    return "";
  }
}

type LoginError = "invalid" | "rate" | "request" | "config" | "email" | "expired";

const ERROR_MESSAGES: Record<LoginError, string> = {
  invalid: "That link has expired. Request a new one.",
  rate: "Too many attempts. Try again later.",
  request: "We could not process that request. Please try again.",
  config: "Investor access is not configured yet.",
  email: "Enter a valid email.",
  expired: "That link has expired. Request a new one.",
};

type StartViewTransition = (callback: () => void) => { finished: Promise<void> };

function withViewTransition(update: () => void) {
  const doc = document as Document & { startViewTransition?: StartViewTransition };
  if (typeof doc.startViewTransition !== "function" || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    update();
    return;
  }
  const root = document.documentElement;
  root.dataset.navDirection = "same";
  doc.startViewTransition(() => {
    flushSync(update);
  }).finished.finally(() => {
    delete root.dataset.navDirection;
  });
}

export function LpLoginForm({
  error,
  sent = false,
}: {
  error?: string;
  sent?: boolean;
}) {
  const initialMessage = error && Object.hasOwn(ERROR_MESSAGES, error)
    ? ERROR_MESSAGES[error as LoginError]
    : sent
      ? "Check your email."
      : "";
  const [status, setStatus] = useState<"form" | "sent">(sent && !error ? "sent" : "form");
  const [message, setMessage] = useState(initialMessage);
  const [pending, setPending] = useState(false);
  const [sentTo, setSentTo] = useState("");
  const [resent, setResent] = useState(false);

  // After a full-page redirect to ?sent=1, remember which address the link went to so Resend works.
  const savedSentTo = useSyncExternalStore(subscribeNoop, readSavedSentTo, () => "");
  const address = sentTo || (status === "sent" ? savedSentTo : "");
  const isError = Boolean(message) && status !== "sent";

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const email = String(new FormData(form).get("email") ?? "").trim();
    if (!email) {
      setMessage(ERROR_MESSAGES.email);
      return;
    }
    setPending(true);
    setMessage("");
    const ok = await requestLink(email);
    setPending(false);
    if (ok) {
      setSentTo(email);
      try {
        sessionStorage.setItem(SENT_TO_KEY, email);
      } catch {
        // Ignore.
      }
      withViewTransition(() => {
        setStatus("sent");
        setMessage("Check your email.");
      });
    }
  }

  async function requestLink(email: string): Promise<boolean> {
    try {
      const response = await fetch("/api/lp/magic", {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ email }),
      });
      const body = (await response.json().catch(() => null)) as { error?: string; ok?: boolean } | null;
      if (body?.error && Object.hasOwn(ERROR_MESSAGES, body.error)) {
        setMessage(ERROR_MESSAGES[body.error as LoginError]);
        setStatus("form");
        return false;
      }
      if (!response.ok) {
        setMessage(ERROR_MESSAGES.request);
        setStatus("form");
        return false;
      }
      return true;
    } catch {
      setMessage(ERROR_MESSAGES.request);
      setStatus("form");
      return false;
    }
  }

  async function onResend() {
    if (!address || pending) return;
    setPending(true);
    setResent(false);
    const ok = await requestLink(address);
    setPending(false);
    if (ok) setResent(true);
  }

  if (status === "sent") {
    return (
      <div className="lp-login-form lp-login-sent" role="status">
        <p className="lp-login-status">Check your email.</p>
        <p className="lp-login-sent-detail">
          {address ? <>We sent a sign-in link to <span className="lp-login-sent-address">{address}</span>.</> : "We sent you a sign-in link."}
          {" "}It can take a minute to arrive.
        </p>
        <div className="lp-login-sent-actions">
          {address ? (
            <button type="button" className="lp-login-text-button" onClick={onResend} disabled={pending} aria-live="polite">
              {pending ? "Sending…" : resent ? "Sent again" : "Resend link"}
            </button>
          ) : null}
          <button
            type="button"
            className="lp-login-text-button"
            onClick={() => {
              setResent(false);
              setMessage("");
              setStatus("form");
            }}
          >
            Use a different email
          </button>
        </div>
      </div>
    );
  }

  return (
    <form className="lp-login-form" action="/api/lp/magic" method="post" onSubmit={onSubmit}>
      <label htmlFor="lp-email" className="lp-login-prompt">Email</label>
      <div className={`lp-login-input-row${isError ? " has-error" : ""}`}>
        <input
          id="lp-email"
          name="email"
          type="email"
          autoComplete="email"
          inputMode="email"
          autoFocus
          required
          maxLength={320}
          spellCheck={false}
          aria-invalid={isError}
          aria-describedby={message ? "lp-login-error" : undefined}
        />
        <button type="submit" disabled={pending} aria-busy={pending}>
          {pending ? (
            <SiteLoader label="Sending sign-in link" />
          ) : (
            <>
              Get sign-in link
              <UIIcon name="arrow-right" />
            </>
          )}
        </button>
        <div className="lp-login-feedback">
          {message ? (
            <p id="lp-login-error" className="lp-login-error" role="alert">
              {message}
            </p>
          ) : null}
        </div>
      </div>
    </form>
  );
}
