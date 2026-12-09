# Oja Marketplace (buyer app)

Where buyers find verified local professionals, book them, pay into escrow, chat, post jobs and review the work. It has **no data of its own**: everything comes from the Oja API.

## Run

```bash
cp .env.example .env.local     # set OJA_API_URL (server-side)
npm ci
npm run dev                    # http://localhost:3000
```

## How a job flows

1. Buyer finds a worker (only admin-verified workers are listed) and sends a **booking request** with a date and an offered price. Nothing is charged.
2. The worker accepts. The buyer sees **Pay into escrow** on *My bookings* and is redirected to the payment gateway's hosted checkout (card details never touch Oja).
3. On return, the app confirms the payment with the server (`/bookings?pay=<ref>`); the gateway webhook is the source of truth.
4. The worker delivers. The buyer **confirms** (releases escrow) or **reports a problem** (freezes the money for an admin ruling). If the buyer does nothing, escrow auto-releases 72 hours after delivery.
5. The buyer leaves a review.

## Notes

- Sessions: 15-minute access tokens with rotating refresh tokens, held in `httpOnly; SameSite=Lax` cookies by a same-origin proxy (`app/api/oja`, `lib/bff.ts`), so page scripts never see a token; a strict CSP (`connect-src 'self'`, see `next.config.mjs`) backs it up. Worker accounts are turned away with a pointer to the worker portal.
- Chat is REST + polling (every few seconds). The API also offers Socket.IO for a future live upgrade.
- `NEXT_PUBLIC_*` values are baked in at build time. Add this app's origin to the API's `CORS_ORIGINS` and set the API's `BUYER_PORTAL_URL` to it.
- Sign-up shows "you agree to the Terms and Privacy Policy" with links to `<NEXT_PUBLIC_LANDING_URL>/terms` and `/privacy` (hosted by the landing page). Set `NEXT_PUBLIC_LANDING_URL` so the links appear.
- New accounts must confirm their email (link sent by the API, handled at `/verify-email`) before paying, adding a bank account or uploading an ID; an amber banner prompts for it until then.
