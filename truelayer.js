import crypto from "crypto";

// ── TrueLayer endpoints (live) ──
// For sandbox, swap to:
//   AUTH:  https://auth.truelayer-sandbox.com
//   API:   https://api.truelayer-sandbox.com
export const TL_AUTH = "https://auth.truelayer.com";
export const TL_API = "https://api.truelayer.com";

// ── Cookie parsing ──
export function parseCookies(header = "") {
  return Object.fromEntries(
    header
      .split(";")
      .map(c => {
        const [k, ...v] = c.trim().split("=");
        return [k, decodeURIComponent(v.join("="))];
      })
      .filter(([k]) => k)
  );
}

// ── Encryption (AES-256-GCM) for the refresh token cookie ──
// The refresh token is long-lived and sensitive, so we never store it in
// plaintext. COOKIE_SECRET is set as a Vercel environment variable.
const ALGO = "aes-256-gcm";

function key() {
  return crypto
    .createHash("sha256")
    .update(process.env.COOKIE_SECRET || "change-me-in-env")
    .digest();
}

export function encrypt(text) {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv(ALGO, key(), iv);
  const enc = Buffer.concat([cipher.update(text, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return Buffer.concat([iv, tag, enc]).toString("base64url");
}

export function decrypt(data) {
  const buf = Buffer.from(data, "base64url");
  const iv = buf.subarray(0, 12);
  const tag = buf.subarray(12, 28);
  const enc = buf.subarray(28);
  const decipher = crypto.createDecipheriv(ALGO, key(), iv);
  decipher.setAuthTag(tag);
  return decipher.update(enc, undefined, "utf8") + decipher.final("utf8");
}

// ── Exchange an authorization code for tokens ──
export async function exchangeCode(code) {
  const res = await fetch(`${TL_AUTH}/connect/token`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "authorization_code",
      client_id: process.env.TRUELAYER_CLIENT_ID,
      client_secret: process.env.TRUELAYER_CLIENT_SECRET,
      redirect_uri: process.env.TRUELAYER_REDIRECT_URI,
      code,
    }),
  });
  return res.json();
}

// ── Get a fresh access token from a stored refresh token ──
export async function refreshAccessToken(refreshToken) {
  const res = await fetch(`${TL_AUTH}/connect/token`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "refresh_token",
      client_id: process.env.TRUELAYER_CLIENT_ID,
      client_secret: process.env.TRUELAYER_CLIENT_SECRET,
      refresh_token: refreshToken,
    }),
  });
  return res.json();
}

// ── Cookie builders ──
export function setCookie(name, value, maxAgeSeconds) {
  return `${name}=${value}; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=${maxAgeSeconds}`;
}
export function clearCookie(name) {
  return `${name}=; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=0`;
}
