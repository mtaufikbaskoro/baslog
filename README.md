# Baslog

Baslog is a Next.js application. It can run locally with Node.js or as a Docker Compose stack.

## Run with Docker

Requirements: Docker Engine/Desktop with Compose support, plus PostgreSQL 15+ and a media storage provider. Compose starts the app; it does not start PostgreSQL or object storage. Supabase can provide both PostgreSQL and Storage, or use external PostgreSQL with MinIO.

1. Create `.env.docker` and set `SESSION_SECRET` to a random value of at least 32 characters. Do not commit this file.
2. Configure the database and media provider:
   - **Supabase:** set `DATABASE_URL` to the Supabase PostgreSQL connection string. Set `MEDIA_STORAGE_PROVIDER=supabase`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, and `SUPABASE_STORAGE_BUCKET`; create the bucket first. Keep the service-role key server-only and never expose it via a `NEXT_PUBLIC_` variable.
   - **External PostgreSQL + MinIO:** set `DATABASE_URL` to PostgreSQL and configure `MINIO_ENDPOINT`, `MINIO_BUCKET`, `MINIO_ACCESS_KEY`, `MINIO_SECRET_KEY`, and `MINIO_PUBLIC_BASE_URL`. `MEDIA_STORAGE_PROVIDER=minio` is the default.
   - For schema changes, review the migrations and run the manual migration service (next step) against the intended database. Do not run migrations automatically during app startup.
3. Apply pending migrations explicitly when needed:

   ```bash
   docker compose --env-file .env.docker run --rm db-migrate
   ```

   This one-shot container receives `DATABASE_URL` from `.env.docker` and runs `prisma db migrate`; it is not started by `up` or by the app container. Confirm the database target before running.

   **Supabase:** set `DATABASE_URL` in `.env.docker` to the connection string for the intended Supabase project, then run the command above from the repository root. Use a database connection and role that can apply DDL migrations (direct connection is recommended when reachable; otherwise use a Supabase pooler mode suitable for migrations). Run this once per target database/environment after reviewing the pending migration. Do not use the Supabase browser publishable/anon key as `DATABASE_URL`.

4. Build and start the app:

   ```bash
   docker compose --env-file .env.docker up --build app
   ```

    The app starts independently; it does not run database migrations on each rebuild or restart.

5. Open [http://localhost:3000](http://localhost:3000). For MinIO, configure its app endpoint and browser-accessible base URL. Supabase media is served through the app's media route.

Stop with `Ctrl+C`, or run `docker compose --env-file .env.docker down`. Supabase manages its database and Storage; MinIO data remains managed by its external service.

To build only the production application image, run `docker build -t baslog .`. The image expects PostgreSQL and media storage to be supplied externally through environment variables.

Do not commit `.env.docker` or put real secrets in the image. For production, use deployment secrets and a TLS-terminating reverse proxy. Check current Supabase plan limits for storage and egress before relying on the Free plan.

### Create an admin account

After the database schema has been initialized, create an admin account using the database configured in `.env.docker`:

```bash
node --env-file=.env.docker --import=tsx scripts/create-account.ts
```

The script prompts for an email, optional username and name, and a password of at least 12 characters. It stores a password hash and creates the account with the `admin` role. Confirm that `DATABASE_URL` points to the intended database before running it. Do not pass passwords or database credentials as command-line arguments.

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
