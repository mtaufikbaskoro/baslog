# Baslog

Baslog is a Next.js application. It can run locally with Node.js or as a Docker Compose stack.

## Run with Docker

Requirements: Docker Engine/Desktop with Compose support, plus PostgreSQL 15+ and MinIO running separately on your laptop. Compose starts only the app and its one-shot database initializer; it does not start the database or object storage.

1. Copy `.env.example` to `.env.docker` and replace the example passwords and `SESSION_SECRET`. Use a random session secret of at least 32 characters.
2. Start PostgreSQL separately on your laptop, create the `baslog` database and its user, and ensure it accepts connections from Docker Desktop. Set `DATABASE_URL` in `.env.docker` to that database; `host.docker.internal` resolves to your laptop from the app container.
3. Start MinIO separately on your laptop. Create the bucket named by `MINIO_BUCKET` (default `baslog`) and configure the access key and secret in `.env.docker` to match that MinIO server. Ensure the bucket is readable by browsers according to your testing needs.
4. Build and start the app:

   ```bash
   docker compose --env-file .env.docker up --build
   ```

   On first start, Compose initializes the external database additively with `prisma db init`. The database initializer is a one-shot service; run `docker compose --env-file .env.docker run --rm db-init` again after changing the Prisma contract when you intentionally want to apply additive schema changes. Ensure PostgreSQL is running before starting Compose.

5. Open [http://localhost:3000](http://localhost:3000). `.env.docker` uses `MINIO_ENDPOINT=http://host.docker.internal:9000` for app-to-MinIO traffic and `MINIO_PUBLIC_BASE_URL=http://localhost:9000/baslog` for browser-to-MinIO traffic. Update both if your local MinIO listens on another address or port.

Stop the app with `Ctrl+C`, or run `docker compose --env-file .env.docker down`. Database and object data remain managed by the separate PostgreSQL and MinIO services.

To build only the production application image, run `docker build -t baslog .`. The application image expects PostgreSQL and S3-compatible storage to be supplied externally through the environment variables in `.env.example`; Compose supplies local services for convenience.

Do not commit `.env.docker` or put real secrets in the image. For a production deployment, use managed/persistent database and object storage where possible, publish the app behind a TLS-terminating reverse proxy, and provide secrets through the deployment platform.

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
