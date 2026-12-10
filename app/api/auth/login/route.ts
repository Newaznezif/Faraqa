import { createHmac, timingSafeEqual } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";

function safeEqual(input: string, expected: string) {
  const a = Buffer.from(input);
  const b = Buffer.from(expected);
  if (a.length !== b.length) {
    const padded = Buffer.alloc(b.length || 1);
    a.copy(padded, 0, 0, Math.min(a.length, padded.length));
    timingSafeEqual(padded, Buffer.alloc(padded.length));
    return false;
  }
  return timingSafeEqual(a, b);
}

export async function POST(request: NextRequest) {
  const usernameExpected = process.env.FARAQA_USERNAME;
  const passwordExpected = process.env.FARAQA_PASSWORD;
  const secret = process.env.FARAQA_AUTH_SECRET;

  if (!usernameExpected || !passwordExpected || !secret) {
    return NextResponse.json({ error: "Authentication is not configured. Contact the system administrator." }, { status: 503 });
  }

  let body: { username?: unknown; password?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const username = typeof body.username === "string" ? body.username.trim() : "";
  const password = typeof body.password === "string" ? body.password : "";
  const usernameValid = safeEqual(username, usernameExpected);
  const passwordValid = safeEqual(password, passwordExpected);

  if (!(usernameValid && passwordValid)) {
    return NextResponse.json({ error: "Incorrect username or password." }, { status: 401 });
  }

  const expiresAt = Date.now() + 12 * 60 * 60 * 1000;
  const payload = Buffer.from(JSON.stringify({ username: usernameExpected, expiresAt })).toString("base64url");
  const signature = createHmac("sha256", secret).update(payload).digest("base64url");
  const response = NextResponse.json({ ok: true });
  response.cookies.set("faraqa_session", payload + "." + signature, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    expires: new Date(expiresAt),
  });
  return response;
}
