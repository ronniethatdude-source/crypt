# Crypt × TrueLayer backend

A small, secure backend that lets your **Crypt** app show **live bank balances**
via TrueLayer Open Banking. It deploys free on Vercel as serverless functions.

Your TrueLayer **client secret never touches the browser** — it lives only in
this backend, and the refresh token is stored encrypted in an httpOnly cookie.

---

## What's inside

```
crypt-backend/
├── api/
│   ├── connect.js      → starts the bank-login flow
│   ├── callback.js     → receives the code, gets tokens, stores them safely
│   ├── balances.js     → returns your accounts + live balances
│   └── disconnect.js   → removes the stored token
├── lib/
│   └── truelayer.js    → shared helpers (encryption, token exchange)
├── package.json
├── vercel.json
└── .env.example
```

---

## Setup (≈ 10 minutes)

### 1. Get your TrueLayer credentials
In the [TrueLayer Console](https://console.truelayer.com) → your app → **Settings**:
- copy your **Client ID**
- you should already have your **Client Secret** (the text file from when you made the app)

### 2. Deploy to Vercel
1. Put this `crypt-backend` folder in a GitHub repo (or run `vercel` from the
   folder using the [Vercel CLI](https://vercel.com/docs/cli)).
2. Import the repo at [vercel.com/new](https://vercel.com/new) and deploy.
3. Note your deployment URL, e.g. `https://crypt-yourname.vercel.app`.

### 3. Register your redirect URI in TrueLayer
Back in the TrueLayer Console → **Settings → Redirect URIs**, add:
```
https://crypt-yourname.vercel.app/api/callback
```
(Replace with your real Vercel URL. Redirect URIs can take ~15 min to activate.)

### 4. Add environment variables in Vercel
Vercel → your project → **Settings → Environment Variables**. Add the five from
`.env.example`:

| Variable | Value |
|---|---|
| `TRUELAYER_CLIENT_ID` | your client ID |
| `TRUELAYER_CLIENT_SECRET` | your client secret |
| `TRUELAYER_REDIRECT_URI` | `https://crypt-yourname.vercel.app/api/callback` |
| `APP_URL` | where Crypt lives, e.g. `https://crypt-yourname.vercel.app` |
| `COOKIE_SECRET` | a random string — run `openssl rand -hex 32` |

Redeploy after adding them.

### 5. Connect from Crypt
- Tapping **"Connect bank"** in Crypt should open:
  `https://crypt-yourname.vercel.app/api/connect`
- After you log into your bank and approve, you're sent back to Crypt with
  `?bank_connected=true`.
- Crypt then fetches `GET /api/balances` (with `credentials: "include"`) and
  shows your real balances.

---

## Important: cookies need the same domain

The refresh token is stored in an httpOnly cookie. For the browser to send that
cookie back to `/api/balances`, **Crypt and this backend should be on the same
domain.** The simplest setup is to deploy the Crypt frontend on this *same*
Vercel project — then everything shares `crypt-yourname.vercel.app` and it just
works, no CORS headaches.

If you host Crypt elsewhere, you'll need cross-site cookies
(`SameSite=None`) plus matching CORS, which modern browsers increasingly
restrict for third-party contexts.

---

## ⚠️ Live access is regulated

TrueLayer's **sandbox** works for anyone immediately. Their **live** environment
(reading real consumer bank accounts) is a regulated activity in the UK —
TrueLayer generally requires you to be **FCA-authorised** or registered as an
**agent** of an authorised firm before enabling live access. If live is blocked
on your account, test everything on sandbox first by swapping the endpoints in
`lib/truelayer.js`:

```js
export const TL_AUTH = "https://auth.truelayer-sandbox.com";
export const TL_API  = "https://api.truelayer-sandbox.com";
```

---

## Quick test

After deploying, visit `https://crypt-yourname.vercel.app/api/connect` directly
in your browser. You should land on TrueLayer's bank picker. That confirms the
client ID and redirect URI are wired up correctly.
