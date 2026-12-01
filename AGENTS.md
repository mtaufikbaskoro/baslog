<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## UI and component guidelines

- Use the existing shadcn/ui components and conventions for UI. Before adding a new UI component, inspect the existing components and reuse or extend one where appropriate to avoid duplication.
- Use `react-hook-form` for form state and validation when implementing forms; follow the existing project patterns.
- Use TanStack libraries when they are appropriate for the task (for example, TanStack Query for server-state fetching or TanStack Table for data tables). Check the project dependencies and existing usage first, and do not add a TanStack dependency when it is not needed.

## Admin CRUD feedback and error handling

- For every create, update, and delete flow in `app/admin/`, provide consistent, accessible success and failure feedback using the project's existing shadcn/ui alert or toast pattern. Inspect installed components and conventions before adding dependencies or new components; do not use `window.alert`.
- Handle Server Action failures at the client boundary and show concise, user-safe Indonesian messages. Never render, serialize, or expose raw database/Prisma errors, stack traces, SQL, or internal exception details in the frontend. Map expected validation/business-rule errors to friendly messages and use a generic message for unexpected failures.
- Ensure each CRUD operation reports success only after it completes, reports failure without closing/resetting the form, and provides pending/disabled state where appropriate. Keep confirmation flows and accessible status/alert semantics consistent.
- Preserve useful diagnostics in development: during `dev`, unexpected CRUD/database failures may be logged server-side (with sensitive values redacted) and shown in the development-only developer console/overlay when appropriate. Keep production (`start`) output and browser UI free of raw database/Prisma errors, stack traces, SQL, and internal exception details.
- In every mode, show only safe, actionable messages in the user-facing UI; never log secrets or sensitive data. Avoid adding browser-console logging for CRUD/database failures, and verify production behavior separately from development diagnostics.
