import { NextResponse } from "next/server";
import crypto from "crypto";
import { API_BASE_URL } from "@/lib/config";

// Random per-boot key for offline demo sessions. Never a hardcoded secret.
const OFFLINE_SECRET = crypto.randomBytes(32).toString("hex");

// Public demo accounts (listed on the login page). These are the ONLY accounts
// allowed in when the backend cannot be reached. Everyone else must be
// verified by the backend.
const DEMO_ACCOUNTS: Record<string, { name: string; role: string }> = {
  "admin@claimsense.ai": { name: "Nihar Sahu", role: "Admin" },
  "adjuster@claimsense.ai": { name: "Claims Adjuster", role: "Adjuster" },
  "customer@claimsense.ai": { name: "Demo Customer", role: "Policyholder" },
};
const DEMO_PASSWORD = "password123";

const COOKIE_BASE = {
  path: "/",
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  maxAge: 86400,
};

function base64Url(str: string) {
  return Buffer.from(str).toString("base64").replace(/=/g, "").replace(/\+/g, "-").replace(/\//g, "_");
}

function generateSignedJwt(email: string) {
  const secret = process.env.JWT_SECRET_KEY || process.env.SECRET_KEY || OFFLINE_SECRET;
  const header = base64Url(JSON.stringify({ alg: "HS256", typ: "JWT" }));
  const payload = base64Url(
    JSON.stringify({ sub: email, exp: Math.floor(Date.now() / 1000) + 86400 })
  );
  const data = `${header}.${payload}`;
  const signature = crypto
    .createHmac("sha256", secret)
    .update(data)
    .digest("base64")
    .replace(/=/g, "")
    .replace(/\+/g, "-")
    .replace(/\//g, "_");
  return `${data}.${signature}`;
}

function sessionResponse(token: string, user: { full_name: string; email: string; role: string }) {
  const response = NextResponse.json({ ok: true, redirect: "/dashboard" });
  response.cookies.set({ name: "cs_token", value: token, httpOnly: true, ...COOKIE_BASE });
  response.cookies.set({
    name: "cs_user_info",
    value: JSON.stringify(user),
    httpOnly: false,
    ...COOKIE_BASE,
  });
  return response;
}

function nameFromEmail(email: string) {
  return email.split("@")[0].replace(/[._]/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const email = String(body?.email || "").trim();
    const password = String(body?.password || "");

    if (!email || !password) {
      return NextResponse.json({ error: "Email and password are required." }, { status: 400 });
    }

    const normalizedEmail = email.toLowerCase();
    const demo = DEMO_ACCOUNTS[normalizedEmail];

    let loginRes: Response | null = null;
    const controller = new AbortController();
    // Free-tier backends sleep; give a cold start time to wake up.
    const timeoutId = setTimeout(() => controller.abort(), 25000);
    try {
      loginRes = await fetch(`${API_BASE_URL}/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: normalizedEmail, password }),
        signal: controller.signal,
      });
    } catch (err) {
      console.warn("Backend auth unreachable:", err);
    } finally {
      clearTimeout(timeoutId);
    }

    if (loginRes && loginRes.ok) {
      const loginData = await loginRes.json();
      let profile = {
        full_name: demo?.name || nameFromEmail(normalizedEmail),
        email: normalizedEmail,
        role: demo?.role || "User",
      };
      try {
        const meRes = await fetch(`${API_BASE_URL}/auth/me`, {
          headers: { Authorization: `Bearer ${loginData.access_token}` },
          cache: "no-store",
        });
        if (meRes.ok) {
          const me = await meRes.json();
          profile = {
            full_name: me.full_name || profile.full_name,
            email: me.email || profile.email,
            role: me.role || profile.role,
          };
        }
      } catch {
        // profile from email is fine
      }
      return sessionResponse(loginData.access_token, profile);
    }

    // Backend down or erroring: only the public demo accounts may enter.
    const backendUnavailable = !loginRes || loginRes.status >= 500 || loginRes.status === 404;
    if (backendUnavailable && demo && password === DEMO_PASSWORD) {
      return sessionResponse(generateSignedJwt(normalizedEmail), {
        full_name: demo.name,
        email: normalizedEmail,
        role: demo.role,
      });
    }

    if (backendUnavailable) {
      return NextResponse.json(
        { error: "Login server is waking up or unavailable. Try again in a minute, or use Quick Demo Login." },
        { status: 503 }
      );
    }

    let detail = "Invalid email or password.";
    try {
      const errData = await loginRes!.json();
      if (typeof errData?.detail === "string") detail = errData.detail;
    } catch {
      // ignore
    }
    return NextResponse.json({ error: detail }, { status: 401 });
  } catch (error: any) {
    return NextResponse.json({ error: error?.message || "Internal server error" }, { status: 500 });
  }
}
