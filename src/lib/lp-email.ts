export function normalizeEmail(value: string) {
  return value.trim().toLowerCase();
}

/** Exact @machinespirit.com only: no subdomains, aliases, or lookalike domains. */
export function isMachineSpiritEmail(value: string) {
  const email = normalizeEmail(value);
  const at = email.lastIndexOf("@");
  if (at <= 0 || at !== email.indexOf("@")) return false;
  return email.slice(at + 1) === "machinespirit.com";
}
