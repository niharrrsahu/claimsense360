// Backend base URL. Set NEXT_PUBLIC_API_URL in Vercel to override.
// The old Railway deployment was shut down, so a leftover Railway value is ignored.
const PROD_BACKEND = "https://claimsense360-api.onrender.com";
const DEV_BACKEND = "http://localhost:8000";

function pickBackend(): string {
  const candidates = [process.env.NEXT_PUBLIC_API_URL, process.env.API_URL];
  for (const raw of candidates) {
    const url = (raw || "").trim().replace(/\/+$/, "");
    if (url && !url.includes("railway.app")) return url;
  }
  return process.env.NODE_ENV === "production" ? PROD_BACKEND : DEV_BACKEND;
}

export const API_BASE_URL = pickBackend();
