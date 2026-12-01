"use client";

import { useState, type FormEvent } from "react";
import { flushSync } from "react-dom";
import { UIIcon } from "@/components/icons";
import { SiteLoader } from "@/components/site-loader";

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
        return;
      }
      if (!response.ok) {
        setMessage(ERROR_MESSAGES.request);
        setStatus("form");
        return;
      }
      withViewTransition(() => {
        setStatus("sent");
        setMessage("Check your email.");
      });
    } catch {
      setMessage(ERROR_MESSAGES.request);
      setStatus("form");
    } finally {
      setPending(false);
    }
  }

  if (status === "sent") {
    return (
      <p id="lp-login-error" className="lp-login-status" role="status">
        Check your email.
      </p>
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
