# ShopSmart Shopping Platform

ShopSmart is a full-stack e-commerce monorepo. The frontend is a React and
TypeScript single-page application served by Vite. The backend is a TypeScript
Express REST API, with MongoDB persistence managed by Mongoose. Selenium
automation covers the main customer and admin workflows.
Access it below:

Link: https://shopsmart-pink.vercel.app/


<img width="1869" height="826" alt="image" src="https://github.com/user-attachments/assets/1fe0dbab-fa3b-4ff5-a3f8-65f47d9a8c44" />


## Project structure

```text
.
├── backend/
│   ├── src/
│   │   ├── config/       # Database connection
│   │   ├── models/       # Mongoose users, products, categories, and orders
│   │   ├── routes/       # Auth, catalogue, cart, order, and admin APIs
│   │   ├── scripts/      # Catalogue seed and administrator bootstrap
│   │   ├── app.ts        # Express app and API mounting
│   │   └── server.ts     # Runtime configuration and startup
│   ├── .env.example
│   ├── package.json
│   └── tsconfig.json
├── frontend/
│   ├── src/              # React app, styles, and entry point
│   ├── index.html
│   ├── package.json
│   └── vite.config.ts
├── tests/
│   └── e2e/              # Selenium end-to-end browser tests
├── .env.example
├── .gitignore
└── package.json          # npm workspaces and root commands
```

## Prerequisites

- Node.js 20.19+ (or 22.12+) and npm. ShopSmart was initialized with Node.js
  26.13.1.
- A MongoDB Atlas database with an authorized database user and network access.
- Google Chrome for Selenium browser tests.
- Visual Studio Code with its integrated PowerShell terminal.

## MongoDB configuration

ShopSmart uses MongoDB Atlas with Mongoose. Create a database user and allow
the development machine in Atlas Network Access. Set `MONGODB_URI` to the
connection string for the `shopsmart` database in `backend/.env`; if that file
does not exist, the backend will not start. All backend configuration is loaded
from `backend/.env`; the backend never falls back to a workspace-root `.env` or
a local MongoDB instance, and it does not load environment files from generated
`dist` folders. Keep credentials private; do not paste them into chat or commit
an `.env` file.

## Install and configure

Run these commands from the ShopSmart project root in a VS Code PowerShell
terminal:

```powershell
npm.cmd install
if (-not (Test-Path backend\.env)) { Copy-Item .env.example backend\.env }
```

If you already have `backend/.env`, the command leaves it unchanged. The root
`.env.example` contains placeholders to copy into `backend/.env`. `.env` files
are ignored by Git; the example contains no credentials.

## Start the application

Open two terminals at the project root.

Terminal 1 — backend:

```powershell
npm.cmd run dev:backend
```

Terminal 2 — frontend:

```powershell
npm.cmd run dev:frontend
```

Open `http://127.0.0.1:5173` to use ShopSmart. The backend loads only
`backend/.env` before starting the database connection. It starts the API only
after Atlas connects; configuration or connection failures are reported
without printing credentials.

Seed or refresh the sample catalogue in Atlas from the project root:

```powershell
npm.cmd run seed --workspace backend
```

The seed inserts 24 sample products across six categories. It upserts by unique
slugs, so running it again updates those sample records instead of duplicating
them.

## Catalogue API

- `GET /api/categories` returns the available categories.
- `GET /api/products` returns products with `page` (default `1`), `limit`
  (default `12`, maximum `48`), optional `search`, optional category `slug`,
  and `sort` (`newest`, `price-asc`, `price-desc`, `name-asc`, or `name-desc`).
- `GET /api/products/:id` returns one product with its populated category.

Product prices are numeric KES amounts, and product records include their image
URL and stock quantity.

## Accounts and administration

Customers can register or sign in from the frontend. Sessions use an HttpOnly,
SameSite cookie; the JWT is not stored in browser local storage. Registration
always creates a customer account. To provision the first administrator, set
`ADMIN_EMAIL` and `ADMIN_PASSWORD` in the current PowerShell process and run:

```powershell
npm.cmd run admin:bootstrap --workspace backend
```

Use an administrator password with 12–128 characters, then remove those
environment variables from the terminal session. The bootstrap command creates
the admin account or grants admin access to the matching existing account.
Administrators can manage products, categories, inventory, order statuses,
customer roles, and store statistics at `/admin`.

Authenticated customers can manage their server-persisted cart, enter delivery
details, view their orders and order statuses, and pay through Paystack's hosted
checkout. ShopSmart does not pass a channel restriction, so Paystack displays
the payment methods enabled for the merchant and KES in its dashboard. ShopSmart
calculates the KES amount from the saved server-side order. The backend verifies
the transaction with Paystack before marking it paid; no card information is
handled by ShopSmart.
The checkout's local Visa, Mastercard, and American Express SVGs are decorative;
Paystack identifies the network on its hosted page. The Paystack wordmark is
also displayed beside a secure-payments notice.

Paystack documents Visa and Mastercard support across its markets and AmEx
support in Kenya, subject to account eligibility. Its mobile-money channel
supports Kenyan M-PESA. Check the Paystack dashboard to enable eligible methods
in test mode. PesaLink availability is account-dependent; Paystack's published
bank-transfer documentation currently lists Nigeria and Ghana, not Kenya, so
confirm PesaLink support with Paystack before expecting it at checkout.

The API also exposes:

- `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`, and
  `POST /api/auth/logout`.
- `GET /api/cart`, `POST /api/cart/items`, `PATCH /api/cart/items/:productId`,
  and `DELETE /api/cart/items/:productId`.
- `GET`/`POST /api/orders` and `GET /api/orders/:id`.
- `POST /api/payments/initialize`, `POST /api/payments/verify`, and the
  signature-verified `POST /api/payments/webhook`.
- Administrator-only routes under `/api/admin` for stats, product/category
  CRUD, customer role management, and order status management.

## Verification

From the project root:

```powershell
npm.cmd run typecheck
npm.cmd run build
npm.cmd run test:payments
Invoke-RestMethod http://127.0.0.1:5000/api/health
npm.cmd run seed --workspace backend
```

The health response includes a `database.status` field. It should be
`connected` when MongoDB is available. The catalogue displays records loaded
from MongoDB Atlas. Paystack's test API is used for payment integration tests;
live keys are rejected by the backend.

## Paystack test configuration

Copy the Paystack test secret key from your Paystack dashboard into
`PAYSTACK_SECRET_KEY` in `backend/.env`. It must be a test key (`sk_test_...`);
live keys are intentionally rejected. Set `PAYSTACK_BASE_URL` to
`https://api.paystack.co` and `PAYSTACK_CALLBACK_URL` to
`http://localhost:5173/payment/callback` for local browser testing. These values
are server-only; the Paystack secret is never sent to the frontend.

The webhook endpoint is `POST /api/payments/webhook`. For local delivery, start
a public HTTPS tunnel to the backend port (for example `ngrok http 5000`), then
register the tunnel URL ending in `/api/payments/webhook` in Paystack's test
dashboard. Set the webhook signing secret from the dashboard in
`PAYSTACK_WEBHOOK_SECRET`. `PAYSTACK_WEBHOOK_URL` in the example is a reminder
of the public URL to register; it does not replace the dashboard configuration.
The webhook validates Paystack's timestamped signature against the raw request
body and also supports the legacy signature header.

Use Paystack's published test cards at
<https://paystack.com/docs/payments/test-payments/>. Test card transactions do
not charge real money. Do not configure live keys or switch the integration to
live mode without explicit approval.

## Selenium end-to-end tests

Start the backend and frontend using the commands above, then open a third
PowerShell terminal at the project root. The test suite builds the project and
uses Selenium Manager to locate or provision ChromeDriver. It exercises the
catalogue, customer registration/cart/checkout, and administrator workflows.
It creates temporary records in the configured Atlas database and removes them
after the run, so explicit opt-in is required:

```powershell
$env:SELENIUM_ALLOW_DATABASE_WRITES = "true"
try {
  npm.cmd run test:e2e
} finally {
  Remove-Item Env:SELENIUM_ALLOW_DATABASE_WRITES -ErrorAction SilentlyContinue
}
```

By default, the browser suite uses `http://localhost:5173` and the API at
`http://localhost:5000/api`. Override these with `SELENIUM_BASE_URL` and
`SELENIUM_API_URL` if the development servers use different addresses. Set
`SELENIUM_HEADLESS=false` to display the Chrome browser during a run.
# Modern-Ecommerce
