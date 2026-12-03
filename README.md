# MerkatoHub: Ethiopian Multi-Vendor Marketplace

> An online marketplace where many sellers sell on one platform, and customers buy from several of them in a single checkout, paying in Ethiopian birr (ETB) with Chapa.

**Why "Merkato"?** Merkato (መርካቶ) is the huge open-air market in Addis Ababa, where thousands of independent traders sell side by side. MerkatoHub brings that idea online.

**In short:**
- Customers browse, search, and check out across several sellers at once
- Sellers apply, get approved by an admin, then manage their own products and orders
- Admins approve sellers and manage categories
- Available in English, Amharic and Afaan Oromoo, with light and dark mode

Built with React, Express, TypeScript, PostgreSQL (Prisma) and Tailwind CSS.

## Features

**Customers**
- Browse and search products, filter by category
- Cart and one-step checkout across several sellers (one order per seller, one payment)
- Pay in ETB with Chapa, with payment verified server-side
- Track orders, cancel unpaid orders
- Sign up, log in, and reset a forgotten password with an emailed 6-digit code

**Sellers**
- Apply to sell and get approved by an admin
- Add, edit, publish and archive products with photo upload (Cloudinary)
- See paid orders and move them through preparing, shipped and delivered

**Admins**
- Review, approve or reject seller applications
- Manage product categories

**Platform**
- httpOnly cookie sessions, role-based access (customer, seller, admin)
- Unpaid orders are cancelled automatically after about 30 minutes and their stock is returned
- Responsive layout for phone, tablet and desktop

## Tech stack

| Layer | Technology |
|---|---|
| Client | React, Vite, Tailwind CSS v4, React Router |
| Server | Node.js, Express 5, TypeScript, Zod |
| Database | PostgreSQL with Prisma |
| Payments | Chapa (ETB) |
| Images | Cloudinary |
| Email | Nodemailer (SMTP) |

## Project structure

```
merkatohub/
├── client/                  React storefront and dashboards
│   └── src/
│       ├── components/      ui, layout, product, cart, order, seller, auth, routing
│       ├── context/         auth, cart, theme, i18n, toast, confirm dialog
│       ├── hooks/
│       ├── i18n/            en, am, om dictionaries
│       ├── pages/
│       ├── services/        the only layer that calls the API
│       └── utils/
└── server/                  Express API
    ├── prisma/              schema.prisma and migrations
    ├── scripts/             promote-admin.ts
    └── src/
        ├── config/          Prisma client
        ├── jobs/            unpaid-order expiry job
        ├── middleware/      auth, origin guard, error handler
        ├── modules/         auth, catalog, cart, orders, payments, seller, admin, uploads
        ├── services/        email
        └── utils/
```

## Getting started

### Prerequisites
- Node.js 20 or newer
- A PostgreSQL database (a free [Neon](https://neon.tech) project works well)
- Optional for full features: a [Chapa](https://chapa.co) test account, a [Cloudinary](https://cloudinary.com) account, and a Gmail app password

### 1. Install
```bash
git clone https://github.com/YOUR-USERNAME/merkatohub.git
cd merkatohub

cd server && npm install
cd ../client && npm install
```

### 2. Configure the server
```bash
cd server
cp .env.example .env      # on Windows PowerShell: Copy-Item .env.example .env
```
Fill in the values in `server/.env`. See [Environment variables](#environment-variables).

### 3. Set up the database
```bash
cd server
npm run db:generate       # generate the Prisma client
npm run db:migrate        # create the tables
```

### 4. Run
In two terminals:
```bash
cd server && npm run dev      # API on http://localhost:4000
cd client && npm run dev      # app on http://localhost:5173
```
The client proxies `/api` to the server, so the session cookie works without extra CORS setup.

### 5. Create your first admin
Register an account in the app, then:
```bash
cd server
# PowerShell
$env:ADMIN_EMAIL="you@example.com"; npm run admin:promote
# macOS / Linux
ADMIN_EMAIL=you@example.com npm run admin:promote
```
Log in again and you land on the admin dashboard. Add a category before sellers can list products.

## Environment variables

All in `server/.env`:

| Variable | Required | Description |
|---|---|---|
| `DATABASE_URL` | Yes | PostgreSQL connection string |
| `PORT` | No | API port, default 4000 |
| `CLIENT_URL` | Yes | Frontend origin, default `http://localhost:5173` |
| `CHAPA_SECRET_KEY` | For payments | Chapa secret key (`CHASECK_TEST-...` in test mode) |
| `CHAPA_WEBHOOK_SECRET` | For webhooks | Used to verify Chapa webhook signatures |
| `CHAPA_CALLBACK_URL` | For payments | Public URL of `/api/payments/chapa/callback` |
| `CHAPA_RETURN_URL` | For payments | Where Chapa sends the customer back, `<client>/payment/return` |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM` | For email | Without them, reset codes print in the server terminal (development only) |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | For uploads | Product photo hosting |
| `UNPAID_ORDER_TTL_MINUTES` | No | Minutes before an unpaid checkout is cancelled, default 30 |
| `EXPIRY_JOB_INTERVAL_MINUTES` | No | How often the cleanup job runs, default 5 |
| `ADMIN_EMAIL` | Admin script only | Account to promote with `npm run admin:promote` |

Never commit `.env`. Only `.env.example` belongs in git.

## Roles

One account has one role.

| Role | How you get it | Dashboard |
|---|---|---|
| Customer | Default for every new account | Shop, cart, orders |
| Seller | Customer applies at **Sell on Merkato**, an admin approves | `/seller`: products and orders |
| Admin | `npm run admin:promote` | `/admin`: seller applications and categories |

## Payments with Chapa

1. Checkout creates one order per seller and **one payment** for the whole checkout.
2. **Pay with Chapa** creates a Chapa transaction and redirects the customer to Chapa's page.
3. After payment, the customer returns to `/payment/return`. The server asks Chapa directly whether the payment succeeded and checks the amount and reference. A redirect, callback or webhook alone never marks anything as paid.
4. On success, every order in the checkout becomes `CONFIRMED` and sellers see them.

Chapa can also call `GET /api/payments/chapa/callback` and `POST /api/payments/chapa/webhook`. Both are verified the same way. Locally, Chapa can't reach `localhost`, so use a tunnel such as ngrok to test callbacks.

If a customer pays after their orders were auto-cancelled, the payment is flagged `PAID_AFTER_CANCELLATION` and logged as `MANUAL REFUND NEEDED`.

## Background job

`server/src/jobs/expire-unpaid.job.ts` runs inside the API process. It cancels checkouts that stay unpaid for `UNPAID_ORDER_TTL_MINUTES`, returns the stock, and first asks Chapa in case the customer paid and closed the tab.

## API overview

All routes are under `/api`.

| Area | Endpoints |
|---|---|
| Auth | `POST /auth/register`, `POST /auth/login`, `POST /auth/logout`, `GET /auth/me`, `POST /auth/forgot-password`, `POST /auth/reset-password` |
| Catalog | `GET /categories`, `GET /products`, `GET /products/:id` |
| Cart | `GET /cart`, `POST /cart/items`, `PATCH /cart/items/:id`, `DELETE /cart/items/:id` |
| Orders | `POST /orders/checkout`, `GET /orders`, `GET /orders/:id`, `POST /orders/:id/cancel` |
| Payments | `POST /payments/:id/initialize`, `POST /payments/:id/verify`, `GET\|POST /payments/chapa/callback`, `POST /payments/chapa/webhook` |
| Seller | `POST /sellers/apply`, `GET /sellers/me`, `GET\|POST /seller/products`, `PATCH\|DELETE /seller/products/:id`, `POST /seller/uploads`, `GET /seller/orders`, `PATCH /seller/orders/:id/status` |
| Admin | `GET /admin/sellers`, `PATCH /admin/sellers/:id/approve`, `PATCH /admin/sellers/:id/reject`, `POST /admin/categories` |

## Languages

English, Amharic (አማርኛ) and Afaan Oromoo, selectable from the header. Dictionaries live in `client/src/i18n/`. Add a key to all three files when you add text to the interface.

## Scripts

**server**: `npm run dev`, `build`, `start`, `typecheck`, `db:generate`, `db:migrate`, `db:check`, `admin:promote`

**client**: `npm run dev`, `build`, `preview`

## Deployment notes

- The session cookie is `SameSite=Lax`. Serve the client and API from the same site, or rewrite `/api` to the API host, otherwise logins won't stick.
- Set `NODE_ENV=production` so cookies are marked `Secure`, and set `CLIENT_URL` to the production origin.
- In production use a transactional email service (Resend, Brevo) instead of Gmail. Only the `SMTP_*` values change.
- The cleanup job runs in the API process. Run a single API instance, or move the job to a scheduler if you scale out.

## Security

- Passwords are hashed with bcrypt, and sessions are stored as hashed tokens in the database
- Password reset codes are hashed, expire after 10 minutes, and lock after 5 wrong tries
- Auth and reset endpoints are rate limited
- Uploads are limited to 5 MB and checked by file signature before they reach Cloudinary

## Roadmap

- Payouts to sellers (Chapa split payments)
- Reviews and ratings
- Seller storefront pages
- Order and shipping notifications by email or SMS

## License

Choose a license for your project (MIT is a common choice) and add a `LICENSE` file.