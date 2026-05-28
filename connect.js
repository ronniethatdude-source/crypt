import crypto from "crypto";
import { TL_AUTH, setCookie } from "../lib/truelayer.js";

// GET /api/connect
// Redirects the user to TrueLayer's bank-login screen.
export default function handler(req, res) {
  const clientId = process.env.TRUELAYER_CLIENT_ID;
  const redirectUri = process.env.TRUELAYER_REDIRECT_URI;

  if (!clientId || !redirectUri) {
    return res.status(500).send("Missing TrueLayer config. Set env vars in Vercel.");
  }

  // A random "state" value protects against CSRF — we check it on callback.
  const state = crypto.randomBytes(16).toString("hex");

  const params = new URLSearchParams({
    response_type: "code",
    client_id: clientId,
    redirect_uri: redirectUri,
    // Scopes: account info + balances, plus offline_access for a refresh token.
    scope: "info accounts balance offline_access",
    // Which banks to offer. uk-ob-all + uk-oauth-all covers UK Open Banking.
    providers: "uk-ob-all uk-oauth-all",
    state,
  });

  res.setHeader("Set-Cookie", setCookie("tl_state", state, 600)); // 10 min
  res.redirect(`${TL_AUTH}/?${params.toString()}`);
}
