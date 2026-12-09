# ShopNest Backend – Phase 7 Test Report

Date: 2026-12-01

## Deliverables

- `postman/ShopNest_Backend_API.postman_collection.json`: exported Postman v2.1 collection with 24 requests grouped into Health, Authentication, Products, and Orders. Every request has an expected JSON response example and test assertions.
- `postman/ShopNest_Local.postman_environment.json`: local environment with `baseUrl` and blank secret admin credential fields.
- `scripts/seedAdmin.js`: idempotent admin initialization; hashes credentials via the User model, refuses to promote an existing regular user, and does not print credentials.
- `tests/seedAdmin.test.js`: automated tests for initial creation, password hashing, idempotency, refusal to promote, and credential validation.
- `npm run seed:admin`: package script for admin initialization.

## Static checks performed

| Check | Result |
|---|---|
| `node --check` across JavaScript files | Passed (25 files) |
| Postman collection JSON parse | Passed |
| Postman environment JSON parse | Passed |
| Postman request count and response examples | Passed (24 requests; all have examples) |
| Postman pre-request/test script syntax | Passed |
| ZIP archive integrity | Passed (`unzip -t`) |

## Runtime checks not completed

- `npm install --no-audit --no-fund` timed out after 120 seconds in this environment.
- `npm test` could not start because Jest is not installed (`jest: not found`).
- MongoDB integration and live HTTP requests were not run because dependencies could not be installed and no MongoDB instance is connected here.
- The Postman collection has been generated and statically validated, but has not been executed against a running API.

## How to complete runtime verification locally

1. Run `npm install` in an environment with access to the npm registry.
2. Configure `.env` and start MongoDB or configure MongoDB Atlas.
3. Run `npm test` and resolve any failing tests.
4. Run `npm run seed:products` and `npm run seed:admin`.
5. Start the API, import the Postman collection/environment, fill the admin environment values, and run the collection from top to bottom.

Do not interpret static checks as successful API integration tests.
