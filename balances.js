import { TL_API, parseCookies, decrypt, refreshAccessToken } from "../lib/truelayer.js";

// GET /api/balances
// Returns the user's connected accounts with current balances.
// Crypt calls this with `credentials: "include"` so the cookie is sent.
export default async function handler(req, res) {
  // Allow the Crypt frontend to call this and send cookies.
  const origin = process.env.APP_URL || "*";
  res.setHeader("Access-Control-Allow-Origin", origin);
  res.setHeader("Access-Control-Allow-Credentials", "true");
  res.setHeader("Access-Control-Allow-Methods", "GET, OPTIONS");

  if (req.method === "OPTIONS") return res.status(204).end();

  const cookies = parseCookies(req.headers.cookie);
  if (!cookies.tl_refresh) {
    return res.status(401).json({ error: "not_connected" });
  }

  try {
    // 1. Use the stored refresh token to get a fresh 1-hour access token.
    const refreshToken = decrypt(cookies.tl_refresh);
    const tokens = await refreshAccessToken(refreshToken);
    const accessToken = tokens.access_token;

    if (!accessToken) {
      return res.status(401).json({ error: "token_refresh_failed", detail: tokens });
    }

    // 2. List all accounts the user shared.
    const accRes = await fetch(`${TL_API}/data/v1/accounts`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    const accData = await accRes.json();
    const list = accData.results || [];

    // 3. Fetch the balance for each account in parallel.
    const accounts = await Promise.all(
      list.map(async acct => {
        let balance = null, currency = null;
        try {
          const balRes = await fetch(
            `${TL_API}/data/v1/accounts/${acct.account_id}/balance`,
            { headers: { Authorization: `Bearer ${accessToken}` } }
          );
          const balData = await balRes.json();
          const b = balData.results?.[0];
          balance = b?.current ?? null;
          currency = b?.currency ?? null;
        } catch {}
        return {
          id: acct.account_id,
          name: acct.display_name,
          provider: acct.provider?.display_name || null,
          last4: acct.account_number?.number?.slice(-4) || null,
          type: acct.account_type || null,
          balance,
          currency,
        };
      })
    );

    res.status(200).json({ accounts, updatedAt: Date.now() });
  } catch (err) {
    res.status(500).json({ error: "fetch_failed", message: String(err) });
  }
}
