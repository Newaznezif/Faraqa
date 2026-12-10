import { NextRequest, NextResponse } from "next/server";

async function isValidSession(token: string | undefined) {
  const secret = process.env.FARAQA_AUTH_SECRET;
  if (!token || !secret) return false;

  const parts = token.split(".");
  if (parts.length !== 2) return false;
  const [payload, signature] = parts;

  try {
    const key = await crypto.subtle.importKey(
      "raw",
      new TextEncoder().encode(secret),
      { name: "HMAC", hash: "SHA-256" },
      false,
      ["verify"]
    );
    const signatureBytes = Uint8Array.from(
      atob(signature.replace(/-/g, "+").replace(/_/g, "/")),
      (character) => character.charCodeAt(0)
    );
    const valid = await crypto.subtle.verify(
      "HMAC",
      key,
      signatureBytes,
      new TextEncoder().encode(payload)
    );
    if (!valid) return false;

    const normalized = payload.replace(/-/g, "+").replace(/_/g, "/");
    const decoded = atob(normalized);
    const bytes = Uint8Array.from(decoded, (character) => character.charCodeAt(0));
    const session = JSON.parse(new TextDecoder().decode(bytes)) as { username?: string; expiresAt?: number };
    return session.username === process.env.FARAQA_USERNAME &&
      typeof session.expiresAt === "number" &&
      session.expiresAt > Date.now();
  } catch {
    return false;
  }
}

export async function middleware(request: NextRequest) {
  const authenticated = await isValidSession(request.cookies.get("faraqa_session")?.value);
  const isLoginPage = request.nextUrl.pathname === "/login";

  if (isLoginPage && authenticated) {
    return NextResponse.redirect(new URL("/", request.url));
  }
  if (!isLoginPage && !authenticated) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("next", request.nextUrl.pathname);
    return NextResponse.redirect(loginUrl);
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|api/auth/login|api/auth/logout).*)"],
};
