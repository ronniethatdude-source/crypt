import { clearCookie } from "../lib/truelayer.js";

// POST or GET /api/disconnect
// Removes the stored refresh token, disconnecting the bank.
export default function handler(req, res) {
  const origin = process.env.APP_URL || "*";
  res.setHeader("Access-Control-Allow-Origin", origin);
  res.setHeader("Access-Control-Allow-Credentials", "true");
  res.setHeader("Set-Cookie", clearCookie("tl_refresh"));
  res.status(200).json({ disconnected: true });
}
