import { randomBytes, scrypt as scryptCallback, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";

const scrypt = promisify(scryptCallback);
const N = 32_768;
const r = 8;
const p = 1;
const KEY_LENGTH = 64;

function readHidden(prompt) {
  return new Promise((resolve, reject) => {
    const input = process.stdin;
    if (!input.isTTY || typeof input.setRawMode !== "function") {
      reject(new Error("Run this script in an interactive terminal so the password can be hidden."));
      return;
    }

    process.stdout.write(prompt);
    input.setRawMode(true);
    input.resume();
    let value = "";

    const onData = (chunk) => {
      for (const char of chunk.toString("utf8")) {
        if (char === "\u0003") {
          input.setRawMode(false);
          input.pause();
          process.stdout.write("\n");
          reject(new Error("Cancelled."));
          return;
        }
        if (char === "\r" || char === "\n") {
          input.setRawMode(false);
          input.pause();
          input.removeListener("data", onData);
          process.stdout.write("\n");
          resolve(value);
          return;
        }
        if (char === "\u0008" || char === "\u007f") {
          value = value.slice(0, -1);
        } else if (char >= " " && char !== "\u007f") {
          value += char;
        }
      }
    };

    input.on("data", onData);
  });
}

try {
  const password = await readHidden("New FARAQA password (hidden): ");
  const confirmation = await readHidden("Confirm password (hidden): ");

  if (password.length < 14) throw new Error("Use a password with at least 14 characters.");
  if (password.length !== confirmation.length || !timingSafeEqual(Buffer.from(password), Buffer.from(confirmation))) {
    throw new Error("The passwords do not match.");
  }

  const salt = randomBytes(16);
  const derived = await scrypt(password, salt, KEY_LENGTH, {
    N,
    r,
    p,
    maxmem: 64 * 1024 * 1024,
  });

  const encoded = [
    "scrypt",
    N,
    r,
    p,
    salt.toString("base64url"),
    Buffer.from(derived).toString("base64url"),
  ].join("$");

  process.stdout.write("\nCopy this value into Vercel as FARAQA_PASSWORD_HASH:\n");
  process.stdout.write(encoded + "\n");
} catch (error) {
  process.stderr.write((error instanceof Error ? error.message : "Unable to generate password hash.") + "\n");
  process.exitCode = 1;
}
