import type { NextRequest } from "next/server";

function firstHeaderValue(value: string | null) {
  return value?.split(",")[0]?.trim() || "";
}

function isLoopback(hostname: string) {
  return hostname === "localhost" || hostname === "127.0.0.1" || hostname === "[::1]";
}

export function isSameOriginRequest(request: NextRequest) {
  const origin = request.headers.get("origin");
  const fetchSite = request.headers.get("sec-fetch-site");
  if (!origin || fetchSite === "cross-site") return false;

  try {
    const originUrl = new URL(origin);
    const forwardedHost = firstHeaderValue(request.headers.get("x-forwarded-host"));
    const requestHost = forwardedHost || firstHeaderValue(request.headers.get("host"));
    if (!requestHost) return origin === request.nextUrl.origin;

    const requestUrl = new URL(`${originUrl.protocol}//${requestHost}`);
    const requestHostname = requestUrl.hostname.toLowerCase();
    const originPort = originUrl.port || (originUrl.protocol === "https:" ? "443" : "80");
    const normalizedRequestPort = requestUrl.port || (originUrl.protocol === "https:" ? "443" : "80");
    const hostnameMatches = originUrl.hostname.toLowerCase() === requestHostname;
    const localAliasMatches =
      process.env.NODE_ENV !== "production" &&
      isLoopback(originUrl.hostname.toLowerCase()) &&
      isLoopback(requestHostname);

    if ((!hostnameMatches && !localAliasMatches) || originPort !== normalizedRequestPort) return false;
    // Vercel production still requires https. Local `next start` is NODE_ENV=production over http.
    return (
      process.env.NODE_ENV !== "production"
      || originUrl.protocol === "https:"
      || (!process.env.VERCEL_ENV && isLoopback(originUrl.hostname.toLowerCase()))
    );
  } catch {
    return false;
  }
}
