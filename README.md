# Stockroom – Inventory UI

React 19 + Vite + JavaScript front end for the Inventory Service (Spring Boot).

Pages: **Stock** (levels, value, low-stock flag, movement ledger per product) · **Products** (register) ·
**Receive goods** (GRN) · **Issue goods** (GIN).

## Sign in and roles

The app opens on a sign-in screen and sends the JWT with every request. The session is kept in
`localStorage` and ends at token expiry, on sign-out, or on any `401` from the API.

- **Admin**: everything, plus registering products and the **Users** page.
- **Stock user**: view stock and products, receive goods (GRN), issue goods (GIN).

The first admin is created by the backend from `ADMIN_USERNAME` / `ADMIN_PASSWORD`.
Hiding pages is only for convenience; the backend enforces the roles.

## Run

```bash
npm install
cp .env.example .env     # optional
npm run dev              # http://localhost:5173
```

Start the backend first (default http://localhost:8080). In dev, Vite proxies `/api` to it, so no CORS setup is needed.
Change the target with `VITE_API_PROXY_TARGET`.

## Production

```bash
npm run build            # output in dist/
```
Serve `dist/` from the same origin as the API (e.g. nginx with `/api` proxied to the service), or set
`VITE_API_BASE_URL` at build time and enable CORS for the UI origin in the backend.
