# Linkwell URL Shortener

A React frontend and Express API for creating, sharing, and managing short URLs.

## Requirements

- Node.js 20.19 or newer
- pnpm 12
- PostgreSQL

## Configure

Create a root `.env` file with:

```env
DATABASE_URL=postgresql://postgres:<password>@localhost:5432/postgres
JWT_SECRET=<a-long-random-secret>
POSTGRES_PASSWORD=<a-local-database-password>
PORT=8000
```

Use the same database password in `DATABASE_URL` and `POSTGRES_PASSWORD` when using the included Docker Compose database. `BACKEND_URL` is optional. Set it if the API is not listening at `http://127.0.0.1:$PORT`; the Vite development proxy uses it as its target.

## Run locally

```sh
pnpm install
pnpm db:push
pnpm dev
```

The React app is available at `http://localhost:5173`, and the API runs on port `8000`. `pnpm dev` starts both processes. The frontend calls the API through `/api`, while Vite proxies short-link paths to Express during development.

## Build and deploy

Build the frontend and start the Express server:

```sh
pnpm install
pnpm build
pnpm start
```

Deploy this as one Node.js service with PostgreSQL available and set `DATABASE_URL`, `JWT_SECRET`, and `PORT` in the hosting environment. Express serves the built `client/dist` frontend and API from the same origin. Apply the Drizzle schema to the deployment database before serving traffic.

The `/health` endpoint can be used for service health checks.
