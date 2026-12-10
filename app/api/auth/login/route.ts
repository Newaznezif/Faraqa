import { createHmac, scrypt, timingSafeEqual } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";

const SCRYPT_N = 32_768;
const SCRYPT_R = 8;
const SCRYPT_P = 1;
const KEY_LENGTH = 64;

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

function parsePasswordHash(encoded: string) {
  const parts = encoded.split("$");
  if (parts.length !== 6 || parts[0] !== "scrypt") return null;
  if (parts[1] !== String(SCRYPT_N) || parts[2] !== String(SCRYPT_R) || parts[3] !== String(SCRYPT_P)) return null;

  try {
    const salt = Buffer.from(parts[4], "base64url");
    const hash = Buffer.from(parts[5], "base64url");
    if (salt.length < 16 || hash.length !== KEY_LENGTH) return null;
    return { salt, hash };
  } catch {
    return null;
  }
}

async function verifyPassword(password: string, encodedHash: string) {
  const parsed = parsePasswordHash(encodedHash);
  if (!parsed) return false;

  const derived = await new Promise<Buffer>((resolve, reject) => {
    scrypt(
      password,
      parsed.salt,
      KEY_LENGTH,
      { N: SCRYPT_N, r: SCRYPT_R, p: SCRYPT_P, maxmem: 64 * 1024 * 1024 },
      (error, key) => {
        if (error) reject(error);
        else resolve(key as Buffer);
      }
    );
  });

  return timingSafeEqual(derived, parsed.hash);
}

export async function POST(request: NextRequest) {
  const usernameExpected = process.env.FARAQA_USERNAME;
  const passwordHash = process.env.FARAQA_PASSWORD_HASH;
  const secret = process.env.FARAQA_AUTH_SECRET;

  if (
    !usernameExpected ||
    !passwordHash ||
    !parsePasswordHash(passwordHash) ||
    !secret ||
    secret.length < 32
  ) {
    return NextResponse.json(
      { error: "Authentication is not configured. Contact the system administrator." },
      { status: 503 }
    );
  }

  const origin = request.headers.get("origin");
  if (origin) {
    try {
      if (new URL(origin).origin !== request.nextUrl.origin) {
        return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
      }
    } catch {
      return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
    }
  }

  if (!request.headers.get("content-type")?.toLowerCase().includes("application/json")) {
    return NextResponse.json({ error: "Unsupported request format." }, { status: 415 });
  }

  let body: { username?: unknown; password?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const username = typeof body.username === "string" ? body.username.trim() : "";
  const password = typeof body.password === "string" ? body.password : "";
  if (!username || !password || password.length > 1024) {
    return NextResponse.json({ error: "Incorrect username or password." }, { status: 401 });
  }

  const usernameValid = safeEqual(username, usernameExpected);
  const passwordValid = await verifyPassword(password, passwordHash);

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
  response.headers.set("Cache-Control", "no-store, max-age=0");
  return response;
}
