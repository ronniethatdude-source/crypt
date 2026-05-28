import { exchangeCode, parseCookies, encrypt, setCookie, clearCookie } from "../lib/truelayer.js";

// GET /api/callback?code=...&state=...
// TrueLayer redirects the user here after they approve access at their bank.
export default async function handler(req, res) {
  const appUrl = process.env.APP_URL || "/";
  const { code, state, error } = req.query;

  // The user denied access, or something failed at the bank.
  if (error) {
    return res.redirect(`${appUrl}?bank_error=${encodeURIComponent(error)}`);
  }

  // Verify the state matches what we set in /api/connect (CSRF protection).
  const cookies = parseCookies(req.headers.cookie);
  if (!state || state !== cookies.tl_state) {
    return res.redirect(`${appUrl}?bank_error=invalid_state`);
  }

  if (!code) {
    return res.redirect(`${appUrl}?bank_error=missing_code`);
  }

  // Exchange the short-lived code for an access token + refresh token.
  const tokens = await exchangeCode(code);

  if (!tokens.refresh_token) {
    const reason = tokens.error_description || tokens.error || "no_refresh_token";
    return res.redirect(`${appUrl}?bank_error=${encodeURIComponent(reason)}`);
  }

  // Store ONLY the refresh token, encrypted, in an httpOnly cookie.
  // The browser can't read it (httpOnly), and it's encrypted at rest.
  const encrypted = encrypt(tokens.refresh_token);

  res.setHeader("Set-Cookie", [
    setCookie("tl_refresh", encrypted, 60 * 60 * 24 * 90), // 90 days
    clearCookie("tl_state"),
  ]);

  res.redirect(`${appUrl}?bank_connected=true`);
}
