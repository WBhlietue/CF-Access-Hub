# Contributing to CF Access Hub Manager

🌐 **English** | [中文](CONTRIBUTING.zh-CN.md)

Thanks for taking the time to contribute! This document describes the development setup, the code conventions used in this repository, and what a good pull request looks like.

By participating in this project you agree to abide by our [Code of Conduct](CODE_OF_CONDUCT.md).

## Table of contents

- [Ways to contribute](#ways-to-contribute)
- [Development setup](#development-setup)
- [Code conventions](#code-conventions)
- [Branch and commit conventions](#branch-and-commit-conventions)
- [Database migrations](#database-migrations)
- [Pull request checklist](#pull-request-checklist)
- [Reporting security issues](#reporting-security-issues)

## Ways to contribute

- **Report a bug** — open an issue with reproduction steps, expected vs actual behavior, and your environment.
- **Suggest a feature** — describe the use case and the problem it solves before proposing an implementation.
- **Improve documentation** — fixes to the README or this file are always welcome.
- **Send code** — keep pull requests focused on a single concern.

> This project is small and opinionated. For non-trivial changes, please open an issue first so we can agree on the direction before you write code.

### Reporting bugs

Please include:

1. What you did (the exact commands or UI actions);
2. What you expected to happen;
3. What actually happened (error message, `code` from the JSON response, logs);
4. Your Node version, and whether you ran locally or against the deployed Worker.

**Never paste secrets** — no `API_TOKEN`, no JWTs, no full `.env` contents.

## Development setup

### Requirements

- Node.js >= 22.12.0
- A Cloudflare account with Zero Trust enabled (only needed for Cloudflare API flows)

### Steps

```bash
git clone <your-repo-url>
cd cfaccess
npm i
cp .env.example .env      # fill in your own values
npm run db:migrate:local  # prepare the local D1 database
npm run dev               # start the Astro dev server
```

For a runtime closer to production, use:

```bash
npm run local             # build + wrangler dev
```

Before opening a pull request, make sure the build passes:

```bash
npm run build
```

## Code conventions

### Language and types

- Business logic is written in **plain JavaScript**.
- TypeScript is used **only** in Astro frontmatter (`---`) and `.ts` files.
- Avoid abstractions in TypeScript: no invented interfaces, type aliases, or generics when a simple type would do.

### Frontend

- Prefer `.astro` components.
- Use **native HTML** elements and behavior (`details`, `dialog`, form validation) instead of recreating them with `div` + styles + JS.
- Write as little JavaScript as possible; prefer zero JS.
- Keep client scripts under roughly 300 lines — beyond that, reconsider the component split.

### Structure

| Concern | Where it goes |
| --- | --- |
| Cloudflare API calls | `src/lib/Cloudflare/` (never call the SDK from business code) |
| Database access | through `ExecuteQuery` only |
| Business logic | `src/lib/<Domain>/` |
| Server mutations | `src/actions/` |
| Errors | raised via `Fail` / `Unwrap` / `ErrorResponse` from `src/lib/Errors.ts` |
| Styles | `src/styles/` (SCSS) |
| Pages | `src/pages/` |

Every user-facing failure must go through the error helpers so it maps to the right HTTP status code. Do not return bare strings from a route.

### Comments

Keep code short and self-explanatory; avoid comments that restate what the code already says.

## Branch and commit conventions

Branch names:

```
feat/<short-description>
fix/<short-description>
docs/<short-description>
```

Commit messages follow the same prefixes, for example:

```
feat: reject deleting the panel's own project
fix: roll back the member row when the policy update fails
docs: document the super admin rules
```

Keep commits atomic: one logical change per commit.

## Database migrations

Never edit an existing migration that has already been applied. Add a new numbered file instead:

```
migrations/0002_add_created_at.sql
```

Then verify and apply:

```bash
npm run db:migrate:local    # local
npm run db:migrate:remote   # remote (only when you actually want to apply it)
```

Any pull request that changes the schema must include its migration file.

## Pull request checklist

- [ ] The change is focused on one concern and the motivation is explained.
- [ ] `npm run build` passes.
- [ ] Schema changes come with a migration file.
- [ ] Documentation (README / this file) is updated when behavior changes.
- [ ] No secrets, tokens, or real emails are included in the diff.

## Reporting security issues

Please **do not** open a public issue for a security problem. Contact the maintainer privately instead, and include a description of the issue, reproduction steps, and the potential impact. You will get an acknowledgement as soon as possible. Contact **WBhlietue@gmail.com**

---

Thanks again for contributing!
