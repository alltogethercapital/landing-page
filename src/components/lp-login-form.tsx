import Link from "next/link";
import { UIIcon } from "@/components/icons";

type LoginError = "invalid" | "rate" | "request" | "config" | "email" | "expired";

const ERROR_MESSAGES: Record<LoginError, string> = {
  invalid: "That access password is not valid.",
  rate: "Too many attempts. Try again later.",
  request: "We could not process that request. Please try again.",
  config: "Investor access is not configured yet.",
  email: "Enter a valid email.",
  expired: "That link has expired. Request a new one.",
};

export type LpLoginMethod = "password" | "email";

function LoginMethods({ method }: { method: LpLoginMethod }) {
  const id = method === "email" ? "lp-email" : "lp-password";
  return (
    <div className="lp-login-methods">
      {method === "password" ? (
        <>
          <label htmlFor={id}>Access password</label>
          <Link href="/lp-login?method=email" replace>Email link</Link>
        </>
      ) : (
        <>
          <label htmlFor={id}>Email link</label>
          <Link href="/lp-login" replace>Access password</Link>
        </>
      )}
    </div>
  );
}

export function LpLoginForm({
  error,
  method = "password",
  sent = false,
}: {
  error?: string;
  method?: LpLoginMethod;
  sent?: boolean;
}) {
  const message = error && Object.hasOwn(ERROR_MESSAGES, error)
    ? ERROR_MESSAGES[error as LoginError]
    : sent && method === "email"
      ? "Check your email."
      : "";
  const isError = Boolean(message) && !sent;
  const isEmail = method === "email";

  return (
    <form className="lp-login-form" action={isEmail ? "/api/lp/magic" : "/api/lp/session"} method="post">
      <LoginMethods method={method} />
      <div className={`lp-login-input-row${isError ? " has-error" : ""}`}>
        {isEmail ? (
          <input
            id="lp-email"
            name="email"
            type="email"
            autoComplete="email"
            inputMode="email"
            autoFocus
            required
            maxLength={320}
            aria-invalid={isError}
            aria-describedby={message ? "lp-login-error" : undefined}
          />
        ) : (
          <input
            id="lp-password"
            name="password"
            type="password"
            autoComplete="current-password"
            autoFocus
            required
            maxLength={256}
            aria-invalid={isError}
            aria-describedby={message ? "lp-login-error" : undefined}
          />
        )}
        <button type="submit">
          {isEmail ? "Send link" : "Sign in"}
          <UIIcon name="arrow-right" />
        </button>
      </div>
      {message ? (
        <p id="lp-login-error" className="lp-login-error" role={isError ? "alert" : "status"}>
          {message}
        </p>
      ) : null}
    </form>
  );
}
