<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## UI and component guidelines

- Use the existing shadcn/ui components and conventions for UI. Before adding a new UI component, inspect the existing components and reuse or extend one where appropriate to avoid duplication.
- Use `react-hook-form` for form state and validation when implementing forms; follow the existing project patterns.
- Use TanStack libraries when they are appropriate for the task (for example, TanStack Query for server-state fetching or TanStack Table for data tables). Check the project dependencies and existing usage first, and do not add a TanStack dependency when it is not needed.
