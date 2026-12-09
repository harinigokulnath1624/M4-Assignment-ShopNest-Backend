# ShopNest Backend

An independent Node.js, Express and MongoDB REST API for ShopNest. The React frontend is intentionally not modified or connected in this phase.

## Phase 2 status

- Express application and HTTP server bootstrapping
- Environment-variable configuration template
- MongoDB connection established before the server listens
- MongoDB connection lifecycle logging and reconnect notifications
- Health endpoint at `GET /api/health`
- Initial CORS allowlist for `http://localhost:5173` and `CLIENT_URL`
- Helmet security headers and JSON request parsing

Authentication, product and order routes will be implemented in their respective phases.

## Requirements

- Node.js 20 or newer
- npm
- MongoDB local instance or MongoDB Atlas database

## Installation

```bash
npm install
cp .env.example .env
```

On Windows PowerShell, use `Copy-Item .env.example .env` instead of `cp`.

Edit `.env` and set `MONGO_URI` to your MongoDB connection string. Keep `.env` private; it is excluded by `.gitignore`.

## Run

```bash
npm run dev
```

For production:

```bash
npm start
```

The server waits for MongoDB to connect before listening on `PORT` (default `5000`). If the initial database connection fails, startup exits with an error rather than accepting requests without the database.

## Health check

`GET http://localhost:5000/api/health`

A `200` response indicates the API and database are available. A `503` response indicates the API process is running but MongoDB is disconnected.

## Environment variables

| Variable | Purpose |
|---|---|
| `PORT` | HTTP port; hosting platforms may provide this automatically |
| `NODE_ENV` | Runtime environment |
| `MONGO_URI` | MongoDB connection string |
| `JWT_SECRET` | JWT signing secret (used in Phase 3) |
| `JWT_EXPIRES_IN` | JWT lifetime (used in Phase 3) |
| `CLIENT_URL` | Comma-separated additional allowed browser origins |
| `ADMIN_EMAIL` | Initial admin email (used by admin seed script) |
| `ADMIN_PASSWORD` | Initial admin password (used by admin seed script) |

## CORS

The local Vite origin `http://localhost:5173` is allowed. Additional origin(s) can be supplied through `CLIENT_URL`, separated by commas. No deployed frontend domain is assumed. Requests without an `Origin` header (for example, Postman) are accepted.

## Frontend independence

Do not place this directory inside the React project. The backend is developed and configured separately; no frontend files or frontend configuration are changed.

## Phase 3 – Authentication

Authentication endpoints are mounted under `/api/auth`:

- `POST /api/auth/register` – creates a regular user account and returns a JWT.
- `POST /api/auth/login` – verifies credentials and returns a JWT.

Example registration body:

```json
{
  "name": "Asha Kumar",
  "email": "asha@example.com",
  "password": "ExamplePass123"
}
```

Example successful response (token shortened):

```json
{
  "success": true,
  "message": "Registration successful.",
  "data": {
    "token": "<jwt>",
    "user": {
      "id": "<mongodb-object-id>",
      "name": "Asha Kumar",
      "email": "asha@example.com",
      "role": "user"
    }
  }
}
```

For protected routes, send `Authorization: Bearer <token>`. The `protect` middleware verifies the token and reloads the current account from MongoDB. `authorize('admin')` is a separate role-check middleware for admin-only routes. Public registration ignores any submitted `role` field and always creates a `user`.

Passwords are hashed with bcrypt (12 salt rounds) and excluded from normal queries and JSON serialization. Authentication routes are rate-limited. Set a long, random `JWT_SECRET` and an appropriate `JWT_EXPIRES_IN` in `.env` before running the server.

## Phase 4 – Product management

Product endpoints are mounted under `/api/products` and read/write real MongoDB documents.

### Product fields

The Product model preserves the ShopNest catalogue field names: `name`, `category`, `price`, `originalPrice`, `rating`, `imageUrl`, and `description`. MongoDB `_id` is the canonical identifier; the original JSON numeric `id` is intentionally not imported. Existing relative image paths are preserved as strings; the backend does not serve or move the frontend image files.

### Product endpoints

| Method | Endpoint | Access | Description |
|---|---|---|---|
| GET | `/api/products` | Public | List products |
| GET | `/api/products?category=Electronics` | Public | Filter by exact category |
| GET | `/api/products?maxPrice=2000` | Public | Filter by maximum price |
| GET | `/api/products?category=Electronics&maxPrice=3000` | Public | Apply both filters |
| GET | `/api/products/:id` | Public | Get one product by MongoDB ObjectId |
| POST | `/api/products` | Admin | Create product |
| PUT | `/api/products/:id` | Admin | Update supported product fields |
| DELETE | `/api/products/:id` | Admin | Delete product |

Write endpoints require `Authorization: Bearer <admin-jwt>`. Regular authenticated users receive `403 Forbidden`; requests without a valid token receive `401 Unauthorized`.

Example create/update body:

```json
{
  "name": "Wireless Headphones",
  "category": "Electronics",
  "price": 2974,
  "originalPrice": 3499,
  "rating": 4.6,
  "imageUrl": "images/products/headphones.jpg",
  "description": "Over-ear wireless headphones with deep bass."
}
```

List responses use `{ "success": true, "count": 1, "data": { "products": [] } }`. Single-product responses use `{ "success": true, "data": { "product": {} } }`.

### Import the original ShopNest catalogue

The exact 12 product records from the React project's `public/products.json` are copied into `data/products.json`. Product field names, categories, values, descriptions, and relative image paths are preserved. The old numeric JSON `id` is omitted because MongoDB `_id` is the canonical product identifier.

After setting `MONGO_URI` in `.env`, run:

```bash
npm run seed:products
```

The seed script upserts by the pair `name` + `category`, so running it again updates those catalogue records instead of inserting another copy. It does not delete products that are not in the seed file. Run it after MongoDB is available.

### Product tests

Product API test cases are in `tests/products.test.js`. Run all automated tests with:

```bash
npm test
```

The tests use `mongodb-memory-server`; the first run may need to download a MongoDB test binary.

## Phase 5 – Order management

Order endpoints are mounted under `/api/orders`. Order creation and order history require a valid user JWT. Updating an order status requires an administrator JWT.

### Order model

An order stores:

- `userId`: the MongoDB user reference that owns the order
- `items`: product reference plus immutable purchase-time `name`, `quantity`, and `price` snapshots
- `totalAmount`: server-calculated order total
- `status`: `pending`, `shipped`, or `delivered`
- `createdAt` and `updatedAt`: Mongoose timestamps

GST/tax is intentionally excluded from `totalAmount`, per the approved project decision. The client must send product IDs and quantities only; submitted prices or totals are ignored. Current product prices are loaded from MongoDB at order creation time. Duplicate product IDs in one request are rejected; send one entry per product with its combined quantity.

### Order endpoints

| Method | Endpoint | Access | Description |
|---|---|---|---|
| POST | `/api/orders` | Authenticated user | Create an order using current database prices |
| GET | `/api/orders/my` | Authenticated user | List only the signed-in user's orders |
| PUT | `/api/orders/:id/status` | Admin | Change status to `pending`, `shipped`, or `delivered` |

Create-order example:

```http
POST /api/orders
Authorization: Bearer <user-jwt>
Content-Type: application/json
```

```json
{
  "items": [
    { "productId": "64f000000000000000000001", "quantity": 2 },
    { "productId": "64f000000000000000000002", "quantity": 1 }
  ]
}
```

The response includes purchase-time item snapshots and a total calculated by the backend. `GET /api/orders/my` filters by the authenticated user's database ID and populates the referenced product's current name, category, and image URL where that product still exists; the stored purchase-time name and price remain available if the product is later edited or deleted.

Update-status example:

```http
PUT /api/orders/<order-id>/status
Authorization: Bearer <admin-jwt>
Content-Type: application/json
```

```json
{ "status": "shipped" }
```

### Order tests

Automated order API tests are in `tests/orders.test.js`. They cover authentication, server-side pricing, tax exclusion, input validation, missing products, duplicate product IDs, user-scoped order history, population, admin-only status updates, and invalid statuses. Run with:

```bash
npm test
```

The tests use `mongodb-memory-server`; the first run may need to download a MongoDB test binary.


## Phase 6 – Security, validation and error handling

Phase 6 hardens the independent API without changing the React frontend, API route names, product fields, or approved order calculation (GST remains excluded).

### Security controls

- Helmet security headers are enabled and the Express `X-Powered-By` header is disabled.
- CORS allows `http://localhost:5173` plus the comma-separated origins in `CLIENT_URL`. Requests without an `Origin` header (such as Postman) remain supported.
- JSON and URL-encoded request bodies are limited to 100 KB; URL-encoded nested objects are disabled and parameter count is capped.
- A global API rate limit defaults to 300 requests per IP per 15 minutes. Authentication endpoints retain a stricter limit of 20 requests per IP per 15 minutes.
- Each request receives an `X-Request-Id`; the same ID is included in API error and health responses to help correlate client reports with server logs.
- Production startup requires `MONGO_URI` and `JWT_SECRET`; production JWT secrets must be at least 32 characters. Never commit `.env` or share production secrets.
- HTTP request/header timeouts are configured, and SIGINT/SIGTERM trigger graceful HTTP and MongoDB shutdown with a bounded fallback timeout.

### Consistent errors

Errors use this response shape:

```json
{
  "success": false,
  "message": "A concise explanation.",
  "requestId": "request-correlation-id"
}
```

Validation errors may also include an `errors` array containing field names and messages. Malformed JSON returns `400`, oversized bodies return `413`, invalid CORS origins return `403`, duplicate unique values return `409`, and unknown routes return `404`. Unexpected server errors return a generic message; stack traces and database details are logged server-side and are not sent to clients.

### Deployment configuration

Set these optional variables only when appropriate for the hosting environment:

| Variable | Purpose |
|---|---|
| `API_RATE_LIMIT_MAX` | Global API requests per IP per 15-minute window (default `300`) |
| `TRUST_PROXY` | Express proxy trust setting; configure only for the known proxy topology (for example, `1` for one trusted proxy) |
| `REQUEST_TIMEOUT_MS` | HTTP request timeout in milliseconds (default `30000`) |

If the deployment runs multiple API instances, the default in-memory rate-limit store is per instance. Use a shared rate-limit store (such as Redis) before relying on the limits as a cluster-wide control. Configure `TRUST_PROXY` only when the platform's proxy arrangement is understood; incorrect proxy trust can allow client IP spoofing and weaken IP-based rate limiting.

### Phase 6 tests

`tests/security.test.js` covers security headers and request IDs, malformed JSON, rejected CORS origins, and suppression of internal error details. Run the complete suite with `npm test` after installing dependencies and ensuring the test MongoDB binary is available.


### Initialize the first administrator

Set `ADMIN_EMAIL` and `ADMIN_PASSWORD` in the private `.env` file (or in the deployment provider's secret environment settings), then run:

```bash
npm run seed:admin
```

The script creates an administrator only when that email is unused. It hashes the password through the User model's bcrypt save hook, does not print the password, does not reset an existing administrator's password, and refuses to silently promote an existing regular user. Public registration always creates a regular user.

## Phase 7 – API testing with Postman

The exported Postman assets are in `postman/`:

- `ShopNest_Backend_API.postman_collection.json` – organized requests for Authentication, Products, and Orders, with expected response examples and Postman assertions.
- `ShopNest_Local.postman_environment.json` – local base URL and secret admin credential placeholders.

### Prepare the local API

1. Install dependencies with `npm install`.
2. Copy `.env.example` to `.env` and configure `MONGO_URI`, `JWT_SECRET`, `ADMIN_EMAIL`, and `ADMIN_PASSWORD`.
3. Start MongoDB (or configure a MongoDB Atlas database).
4. Import the 12 original catalogue products with `npm run seed:products`.
5. Initialize the administrator with `npm run seed:admin`.
6. Start the API with `npm run dev` and confirm `GET http://localhost:5000/api/health` returns HTTP 200 with `database: "connected"`.

### Import and run the Postman collection

1. In Postman, import both JSON files from the `postman/` directory.
2. Select the `ShopNest Local` environment.
3. Set `adminEmail` and `adminPassword` to the same values used by `seed:admin`. These values are intentionally blank in the exported environment; never commit real credentials.
4. Keep `baseUrl` as `http://localhost:5000`, or change it to the deployed API base URL when available.
5. Run the collection requests in their listed order. Registration generates a unique test-user email for each run and stores the returned `userToken`. Admin login stores `adminToken`. Product and order requests save IDs for subsequent requests.

The collection covers:

- Authentication: register, duplicate registration, invalid registration, user login, invalid login, and admin login.
- Products: list, category filter, maximum-price filter, combined filters, lookup by ID, invalid ID, admin create/update/delete, unauthenticated write, and regular-user write denial.
- Orders: create, own-order history, admin status update, regular-user status denial, invalid status, and unauthenticated creation.

Some requests depend on earlier requests: run the collection from top to bottom. The 12-product seed step ensures the initial product lookup has a valid `productId`; the collection then creates its own test product and uses it for the order workflow. Order totals are checked against the item snapshots and exclude GST, as approved for this project.

### Automated tests

Run the automated suite with:

```bash
npm test
```

The suite includes authentication, authorization, product, order, security/error-handling, and admin-initialization tests. Tests use `mongodb-memory-server`; the first successful run may download a MongoDB binary. If your environment is offline, configure a reachable test MongoDB or provide the required cached binary before running the suite.

### Verification boundary

Postman collection and environment JSON are exported and syntax-checked as JSON. JavaScript source files are checked with `node --check`. The API has not been verified against a live MongoDB instance in this environment because dependency installation timed out and no MongoDB service is connected. Do not treat the included Postman examples or test assertions as evidence that the requests have already passed against a running server.

## Phase 8 – Deployment preparation

Deployment configuration and a step-by-step guide are included, but no external hosting or database account has been provisioned from this workspace.

- `render.yaml` provides a Render Blueprint starting point (Node runtime, `npm install`, `npm start`, and `/api/health` health check).
- `docs/PHASE8-DEPLOYMENT.md` covers GitHub preparation, MongoDB Atlas, Render environment variables, product/admin initialization, smoke testing, and connecting the separate React frontend.
- `scripts/smokeTest.js` checks the deployed health endpoint and public product-list response. Run it with `npm run smoke:test -- https://YOUR-SERVICE.onrender.com`.

Before deployment, generate and commit `package-lock.json` when dependency installation is available; then consider changing the Render build command to `npm ci` for deterministic installs. Keep `.env` and all production credentials out of Git. Set `CLIENT_URL` to the exact real frontend origin once it exists; do not invent or use a wildcard origin.

**Deployment status:** prepared, not deployed. No GitHub push, Atlas database, Render service, live URL, or production smoke test is claimed. Follow `docs/PHASE8-DEPLOYMENT.md` to complete account-dependent steps.
