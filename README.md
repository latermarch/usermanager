# User Center + Alipay Recharge Demo

A full-stack demo for a Wondershare-style account center, rewards center, products/subscriptions, user credits and Alipay recharge.

## What is included

- User registration / login with JWT
- Account overview page similar to the screenshots
- Rewards center with points and redeemable Filmora AI credits / cloud storage
- Products page and recharge flow
- Order records
- Alipay page-pay adapter with RSA2 signing and async notification verification
- Mock payment mode for local development when Alipay keys are not configured
- SQLite + Prisma for quick local testing

## Tech stack

- Backend: Node.js, TypeScript, Express, Prisma, SQLite
- Frontend: React, Vite, TypeScript, plain CSS
- Payment: Alipay page pay style gateway signing, with mock mode fallback

## Quick start

```bash
cp .env.example .env
npm install
npm run db:push
npm run seed
npm run dev
```

Open:

- Frontend: http://localhost:5173
- Backend: http://localhost:4000

Demo account after seeding:

```text
email: demo@example.com
password: demo123456
```

## Alipay setup

For local development, payment runs in mock mode unless all required Alipay variables are present.

```env
ALIPAY_APP_ID=your_app_id
ALIPAY_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----"
ALIPAY_PUBLIC_KEY="-----BEGIN PUBLIC KEY-----\n...\n-----END PUBLIC KEY-----"
ALIPAY_GATEWAY=https://openapi-sandbox.dl.alipaydev.com/gateway.do
ALIPAY_NOTIFY_URL=https://your-domain.com/api/payments/alipay/notify
ALIPAY_RETURN_URL=http://localhost:5173/?paid=1
```

For production:

1. Put the backend behind HTTPS.
2. Set `ALIPAY_NOTIFY_URL` to the public HTTPS notify endpoint.
3. Store private keys in a secret manager, not in Git.
4. Verify notifications before marking orders as paid.
5. Add idempotency protection on order status transitions.
6. Add audit logs for balance/credits changes.

## Project structure

```text
apps/
  backend/
    prisma/schema.prisma
    src/index.ts
    src/auth.ts
    src/alipay.ts
    src/seed.ts
  frontend/
    src/App.tsx
    src/api.ts
    src/styles.css
```

## Main API

```text
POST /api/auth/register
POST /api/auth/login
GET  /api/me
GET  /api/products
GET  /api/rewards
POST /api/rewards/:id/redeem
GET  /api/orders
POST /api/payments/alipay/create
POST /api/payments/alipay/notify
GET  /api/mock-pay/:orderNo/complete
```

## Notes

This is a starter project. It demonstrates the architecture and core flows. Before production use, add stronger validation, rate limiting, CSRF strategy for cookie auth, role based admin APIs, refund reconciliation, payment reconciliation jobs, and real subscription entitlement rules.
