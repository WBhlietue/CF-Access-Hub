# CF Access Hub Manager · Cloudflare Access 权限管理面板

> Access control through the Cloudflare API, business permissions through D1.

🌐 **English** | [中文](README.zh-CN.md)




[![License](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![Cloudflare Workers](https://img.shields.io/badge/Cloudflare-Workers-F38020?logo=cloudflare&logoColor=white)](https://workers.cloudflare.com/)
[![Astro](https://img.shields.io/badge/Astro-7-BC52EE?logo=astro&logoColor=white)](https://astro.build/)
[![D1](https://img.shields.io/badge/Database-Cloudflare%20D1-F38020?logo=cloudflare&logoColor=white)](https://developers.cloudflare.com/d1/)
[![Node](https://img.shields.io/badge/node-%3E%3D22.12.0-339933?logo=node.js&logoColor=white)](package.json)
[![PRs Welcome](https://img.shields.io/badge/PRs-welcome-brightgreen.svg)](CONTRIBUTING.md)

---

## Table of Contents

- [What is this](#what-is-this)
- [Why you need it](#why-you-need-it)
- [Core design: two tracks](#core-design-two-tracks)
- [Features](#features)
- [Architecture](#architecture)
- [Tech stack](#tech-stack)
- [Project structure](#project-structure)
- [Getting started](#getting-started)
- [Environment variables](#environment-variables)
- [Commands](#commands)
- [Concepts](#concepts)
- [Database schema](#database-schema)
- [Workflow](#workflow)
- [Service Binding: permission check](#service-binding-permission-check)
- [Permission conventions](#permission-conventions)
- [Error codes](#error-codes)
- [FAQ](#faq)
- [Development](#development)
- [Known limitations](#known-limitations)
- [Roadmap](#roadmap)
- [Contributing](#contributing)
- [License](#license)

---

## What is this

**CF Access Hub Manager** is a permission management panel deployed on Cloudflare Workers. It brings every "must log in to use" project in a team under one roof:

- It creates and adjusts Access applications, policies, protected paths, and email allow-lists through the **Cloudflare API**;
- It maintains its own "project — role — member" permission model in **Cloudflare D1**;
- It tells other business Workers "what exactly is this person in this project" through a **Service Binding**.

The panel itself is protected by an Access application too — it manages itself and consumes itself, making it a bootstrap system.

## Why you need it

Once a team has a dozen internal Workers and internal tools, permission management usually turns into this:

- Every new project means clicking through the Zero Trust dashboard to create an app, configure a policy, and add emails;
- "Who can get in" and "what they can do inside" are scattered across each project's code, and nobody can say for sure;
- To answer "which projects does Jane actually have access to", you have to dig through dashboards one by one.

This project turns the first two into a single workflow and the third into one database query:

| Pain point | How this project solves it |
| --- | --- |
| Creating apps and configuring policies is tedious | Creating a project automatically creates the Access application and a default policy |
| Membership changes require editing two places | Members are edited in the panel and the Access policy allow-list is updated with it |
| Everyone invents their own permission format | Unified as "role + permission payload", customizable per project |
| Business projects reimplement authn/authz | Everything goes through the Service Binding permission check |

## Core design: two tracks

The system consists of two independent tracks that cooperate with each other.

### Track one: access control (never persisted)

**Applications, policies, paths, and email members are read and written live through the Cloudflare API; the database keeps no copy.**

The goal is a single source of truth: the truth about Access lives only on the Cloudflare side, and the panel never maintains a cache that could go stale.

### Track two: business permissions (persisted)

**Projects, project roles, member relations, and users are stored in Cloudflare D1.**

This answers questions Access itself cannot express, such as "who holds which role in which project".

### How the two relate

```
Cloudflare Access  ──▶  Can this person enter the app / path?    (access control)
Local permission   ──▶  What can they do inside this project?    (business permissions)
```

They are linked through `Project.appID` / `Project.aud`: the database stores only the reference and the audience needed for verification, while the application itself always lives in Cloudflare.

## Features

| Module | Capability |
| --- | --- |
| 🗂 **Projects** | Create, edit, and delete projects; an Access application is generated on creation |
| 🛡 **Paths** | Add, edit, and delete Access-protected paths for a project |
| 👥 **Members** | Pick members from platform users and grant a project role, syncing the Access policy allow-list |
| 🎭 **Roles** | Each project defines its own role names and permission payloads, independently of others |
| 🙋 **Users** | Maintain platform users' names and emails; the super admin comes from the first initialization and cannot be transferred |
| 📊 **Overview** | Counts for projects, roles, users, and members, plus per-project statistics |
| 🔌 **Auth API** | Permission lookup for other protected projects via a Worker-to-Worker Service Binding |
| 🚫 **Uniform errors** | Failure messages map to HTTP-semantic error codes and standard JSON responses |

## Architecture

```
                    ① browser requests a protected path
                             │
                             ▼
              ┌──────────────────────────────┐
              │  Cloudflare Access sign-in    │
              └──────────────┬───────────────┘
                             │ on success, carries Cf-Access-Jwt-Assertion
                             ▼
                  ┌────────────────────┐
                  │  Business Worker    │
                  │  (protected app)    │
                  └─────────┬──────────┘
                            │ ② Service Binding RPC: GetPermissions(jwt, projectID)
                            ▼
   ┌─────────────────────────────────────────────────────────────┐
   │  CF Access Hub Manager (this panel, itself Access-protected) │
   │                                                             │
   │   middleware.ts ──▶ CheckPermission ──▶ Astro Actions/Pages  │
   └───────┬──────────────────────────────────────────┬──────────┘
           │ ③ Cloudflare API                          │ ④ D1
           ▼                                           ▼
  Access App / Policy / Path / Email         Users / Project
                                             ProjectRoles / ProjectsMember
```

### Permission check sequence

```
Business Worker                    This panel
    │
    ├─ Cf-Access-Jwt-Assertion ─┐
    ├─ projectID ───────────────┤
    │                           ▼
    │      env.ACCESS.GetPermissions(jwt, projectID)
    │                           │
    │                           ├─ 1. read Project.aud (missing → NOT_FOUND)
    │                           ├─ 2. verify JWT with the TEAM_DOMAIN JWKS (signature, iss, aud)
    │                           ├─ 3. read payload.email → look up Users
    │                           ├─ 4. super admin? → roleName "Super Admin" / "*"
    │                           └─ 5. join ProjectsMember with ProjectRoles
    │                           │
    ◀── { success: true, data: { roleName, permission, username, email } } ─┘
    │
    └─ the business project interprets `permission` on its own
```

## Tech stack

| Area | Choice |
| --- | --- |
| Runtime | Cloudflare Workers (`compatibility_date: 2026-09-15`) |
| Framework | Astro 7 (`output: "server"`) + `@astrojs/cloudflare` |
| Data | Cloudflare D1 (binding `admins`) |
| Server logic | Astro Actions + Middleware |
| Styling | SCSS (`sass`) |
| Token verification | `jose` (remote JWKS + `jwtVerify`) |
| Cloudflare API | official `cloudflare` SDK |
| Type generation | `wrangler types` |
| Scripting | Node.js >= 22.12.0 + `tsx` |

## Project structure

```
cfaccess/
├── src/
│   ├── actions/                 # Astro Actions: Project / Roles / Paths / User / Member
│   ├── components/
│   │   ├── Modals/              # Form modals (project / role / path / member / user)
│   │   ├── Button.astro         # Base components
│   │   ├── Input.astro
│   │   ├── Modal.astro
│   │   └── SideBar.astro
│   ├── layout/                  # Page layout
│   ├── lib/
│   │   ├── Cloudflare/
│   │   │   ├── access/          # Applications, paths, users, policies
│   │   │   ├── worker/          # Worker list, custom domains
│   │   │   └── Cloudflare.ts    # Client initialization
│   │   ├── Database/            # ExecuteQuery, error formatting
│   │   ├── Projects/ Roles/ Members/ Users/ Paths/ Stats/
│   │   ├── Auth/                # Write-permission check
│   │   ├── CheckPermission.ts   # Core permission verification
│   │   └── Errors.ts            # Error codes and HTTP status mapping
│   ├── pages/
│   │   ├── index.astro          # Overview
│   │   ├── users.astro          # User management
│   │   ├── admins.astro         # Administrators
│   │   └── projects/
│   │       ├── index.astro
│   │       └── [slug]/          # Project detail: overview / roles / paths / members
│   ├── sql/                     # Debug SQL (select.sql / clear.sql)
│   ├── styles/                  # SCSS: main / card / modal / table
│   ├── middleware.ts            # Global auth and project checks
│   └── types.ts                 # Type definitions
├── migrations/                  # D1 migrations
├── scripts/
│   ├── init.js                  # One-shot initialization script
│   └── fix.js                   # Fixes the wrangler migration path
├── wrangler.jsonc
└── astro.config.mjs
```

## Getting started

### Prerequisites

- **Node.js** >= 22.12.0
- A Cloudflare account with **Zero Trust** enabled
- An **API token** with edit permissions for **Workers** and **Access (Apps and Policies)**
- (Optional) A domain on Cloudflare if you want a custom hostname

### Deployment steps

#### 1. Get the code

```bash
git clone <your-repo-url>
cd cfaccess
npm i
```

#### 2. Prepare the Cloudflare side

1. Enable **Zero Trust Access** in the Cloudflare dashboard and note your **Team Domain**.
2. Note your **Account ID**.
3. Create an API token with write access to Workers and Access applications/policies.

#### 3. Configure environment variables

```bash
cp .env.example .env
```

Fill in the values from the previous step and complete the admin fields. See [Environment variables](#environment-variables).

#### 4. Check for naming conflicts

Before initializing, make sure there is **no Worker with the same name** in the account. If there is, change both places in `wrangler.jsonc` — they must stay identical:

```jsonc
{
  "name": "cf-access-hub-manager",   // ① Worker name
  "vars": {
    "PROJECT_ID": "cf-access-hub-manager"  // ② the panel's own project ID
  }
}
```

#### 5. Initialize (once)

```bash
npm run init
```

This runs, in order: deploy → fix migration config → remote database migration → create the panel's own Access application and super admin.

> ⚠️ **`init` must only be run once.** Running it again recreates the Access application and re-runs the initialization writes.
>
> ⚠️ The `SUPER_ADMIN_EMAIL` here becomes the **only** super admin. It cannot be transferred or added through the panel afterwards, so double-check it.

#### 6. Subsequent deployments

```bash
npm run deploy
```

### Optional: attach a custom domain

1. After deploying, add a custom domain in the Worker dashboard.
2. The custom domain is not reachable yet — Access does not cover it.
3. Open the panel through the default `*.workers.dev` hostname first.
4. Add that custom domain in the corresponding project's **Path** section.
5. The custom domain now works.

## Environment variables

`.env` (see [.env.example](.env.example)):

| Variable | Required | Description |
| --- | --- | --- |
| `ACCOUNT_ID` | ✅ | Cloudflare account ID |
| `API_TOKEN` | ✅ | API token with Workers and Access apps/policies write access |
| `SUPER_ADMIN_EMAIL` | ✅ | Super admin email, written to `Users.isSuperAdmin` during initialization and added to the panel's Access application policy. **Unique, and cannot be transferred after initialization** |
| `SUPER_ADMIN_NAME` | ✅ | Super admin display name |
| `TEAM_DOMAIN` | ✅ | Zero Trust Team Domain, used to build the JWKS URL for JWT verification |

> `npm run deploy` injects these through `wrangler deploy --secrets-file .env`, so they never appear in `wrangler.jsonc`.

## Commands

| Command | Description |
| --- | --- |
| `npm run dev` | Start the Astro dev server |
| `npm run build` | Build into `dist/` |
| `npm run preview` | Preview the build output |
| `npm run local` | Build, then run with `wrangler dev` (closer to production) |
| `npm run deploy` | Build and deploy to Cloudflare, secrets from `.env` |
| `npm run init` | One-shot setup: deploy → fix config → remote migration → initial data |
| `npm run db` | Create the D1 database `admins` |
| `npm run db:show` | Run `src/sql/select.sql` to inspect current data |
| `npm run db:migrate:local` | Apply migrations locally |
| `npm run db:migrate:remote` | Apply migrations remotely |
| `npm run generate-types` | Generate Worker environment types (`wrangler types`) |

## Concepts

| Concept | Description |
| --- | --- |
| **User** | A platform user, uniquely identified by email |
| **Project** | A Worker together with its Access application |
| **Path** | An Access-protected route |
| **Role** | What a person is and what they may do inside a project |
| **Member** | A platform user granted one role inside one project |

A user may hold different roles in different projects, but **only one role per project**.

## Database schema

Cloudflare D1 (binding `admins`), four tables; see [`migrations/0001_tables.sql`](migrations/0001_tables.sql).

### Users — platform users

| Column | Type | Constraint | Notes |
| --- | --- | --- | --- |
| `email` | text | PK, not null | Email, the unique login/identity key |
| `name` | text | not null | Display name |
| `isSuperAdmin` | int | default 0 | Super admin flag. Written only by the first initialization; the panel exposes no way to change it |

### Project — projects

| Column | Type | Constraint | Notes |
| --- | --- | --- | --- |
| `projectID` | text | PK, not null | Project identifier, equal to the corresponding Worker's `name` |
| `name` | text | not null, unique | Project name |
| `appID` | text | not null | Cloudflare Access application ID (a reference only) |
| `description` | text | not null | Project description |
| `aud` | text | not null | Audience of the Access application, used for JWT verification |

### ProjectRoles — roles inside a project

| Column | Type | Constraint | Notes |
| --- | --- | --- | --- |
| `roleID` | text | PK, not null | Role identifier |
| `projectID` | text | not null, FK → Project | Owning project |
| `roleName` | text | not null | Role name |
| `permissions` | text | not null | Permission payload for this role |

Constraint: `unique(roleID, projectID)`, also referenced by `ProjectsMember` as a composite foreign key.

### ProjectsMember — membership

| Column | Type | Constraint | Notes |
| --- | --- | --- | --- |
| `userEmail` | text | not null, FK → Users(email) | User email |
| `roleID` | text | not null | Role |
| `projectID` | text | not null, FK → Project | Project |

Constraint: `unique(userEmail, projectID)` — **a user holds at most one role per project**; the composite foreign key `(roleID, projectID)` guarantees the role belongs to the same project.

### Relationships

```
Users ──< ProjectsMember >── Project
                 │
                 └──> ProjectRoles ──> Project
```

- A Project owns multiple ProjectRoles.
- A User joins multiple Projects through ProjectsMember, with one role in each.
- `Project.appID` / `Project.aud` point to the Access application on the Cloudflare side; application details are never stored locally.

## Workflow

### Console side (this panel)

1. **Create a Project** — an Access application with the same name and a default policy is created automatically.
2. **Create Users** — register the people who need access.
3. **Create Roles** — each role carries a `roleName` and a `permissions` payload, both defined by you.
4. **Create Paths** — declare which routes in this project need protection.
5. **Bind Members** — pick a user and grant them one role in the project.

Repeat the same steps for every other project.

### Consumer side (other protected Worker projects)

1. Requesting a protected path triggers the Access sign-in page.
2. Take the `Cf-Access-Jwt-Assertion` header (the JWT) plus your own project name (`name` in `wrangler.jsonc`) and call `env.ACCESS.GetPermissions(jwt, projectName)` through the Service Binding.
3. The method verifies the JWT, extracts the email, checks whether that user has access to the project, and returns the `roleName` and `permission` if so.
4. Your project interprets the returned permission, or uses `roleName` directly.

## Service Binding: permission check

The panel exposes a Worker-to-Worker RPC entrypoint named `ServiceBinding` (`src/fetch.ts`). Its `GetPermissions(jwt, projectID)` method calls `CheckPermission` internally for verification and lookup, and returns a `Result`:

```ts
{ success: true, data: { roleName, permission, username, email } }
{ success: false, data: "<message>" }
```

### Caller configuration

Declare the Service Binding in the caller's `wrangler.jsonc`, pointing at the entrypoint:

```jsonc
{
  "services": [
    {
      "binding": "ACCESS",
      "service": "cf-access-hub-manager", // the panel's Worker name
      "entrypoint": "ServiceBinding"
    }
  ]
}
```

### Example

```js
import { env } from "cloudflare:workers";

const jwt = request.headers.get("Cf-Access-Jwt-Assertion") || "";
// projectID is your own project name, i.e. `name` in wrangler.jsonc
const result = await env.ACCESS.GetPermissions(jwt, "my-protected-worker");

if (!result.success) {
  return new Response("Unauthorized", { status: 401 });
}

const { roleName, permission, username, email } = result.data;

// Simple case: check roleName directly
// Complex case: interpret permission yourself, e.g. "vid:write" / "001001" / "rwx--"
if (permission.includes("write")) {
  // ...
}
```

> A complete working caller, middleware and page included: [cf-access-test](https://github.com/WBhlietue/CF-Access-Test).

### Call signature

| Item | Value |
| --- | --- |
| Entrypoint | `ServiceBinding` |
| Method | `GetPermissions(jwt, projectID)` |
| `jwt` | the `Cf-Access-Jwt-Assertion` header value |
| `projectID` | the caller's own project name (`name` in its `wrangler.jsonc`) |

### Response

Success (`success: true`):

```json
{
  "success": true,
  "data": {
    "roleName": "videomanager",
    "permission": "vid:write",
    "username": "Jane Doe",
    "email": "jane@example.com"
  }
}
```

Super admin:

```json
{
  "success": true,
  "data": {
    "roleName": "Super Admin",
    "permission": "*",
    "username": "Admin",
    "email": "admin@example.com"
  }
}
```

Failure (`success: false`; the RPC has no HTTP status, `data` is the plain message, see [Error codes](#error-codes) for the code it maps to):

```json
{ "success": false, "data": "nopermission" }
```

### Verification logic

1. Read the project's `aud` by `projectID`; a missing project returns `success: false` with `"project not found"`.
2. Verify the JWT signature, issuer, and audience using the `TEAM_DOMAIN` JWKS; a failure returns `success: false` with the verification error message.
3. Extract `email` from the payload and confirm the user exists.
4. If the user is a super admin, return `roleName = "Super Admin"` and `permission = "*"` immediately.
5. Otherwise join `ProjectsMember` with `ProjectRoles` on `(userEmail, projectID)`; no row means `success: false` with `"nopermission"`.

## Permission conventions

`roleName` and `permission` are extension fields reserved for different platforms:

- **Simple projects** can branch on `roleName`, e.g. `roleName === "videomanager"`.
- **Complex projects** can define their own `permission` syntax, such as `001001`, `rwx--`, or `read write`.

A video platform, for example, could define:

| roleName | permissions | Meaning |
| --- | --- | --- |
| `videomanager` | `vid:write` | Video manager |
| `reporter` | `v:r` | Read-only reporter |

Interpreting and enforcing these values is up to the consuming project. This panel only manages them — **it does not perform business-level authorization**.

> Write operations in the panel require the current user to hold a role whose `permissions` is `*` or `write`; see `src/lib/Auth/CanWritePermission.ts`.

### Super admin

The super admin is a **one-shot, non-transferable** identity:

- Only the `SUPER_ADMIN_EMAIL` configured in `.env` at initialization is written as super admin (`isSuperAdmin = 1`);
- The panel offers no "make super admin" entry — creating and editing users only touches name and email, never `isSuperAdmin`;
- A super admin account cannot be deleted; `RemoveUser` rejects it outright;
- During verification a super admin ignores project roles and receives `roleName = "Super Admin"` and `permission = "*"` directly.

In other words, the super admin is the **deployer identity**: whoever puts their email into `SUPER_ADMIN_EMAIL` at initialization is the super admin, and that identity can never be handed over or duplicated through the panel.

## Error codes

Error responses share the shape `{ "code": "...", "message": "..." }`; the mapping lives in [`src/lib/Errors.ts`](src/lib/Errors.ts).

| code | HTTP | When |
| --- | --- | --- |
| `FORBIDDEN` | 403 | No permission (`nopermission`) |
| `UNAUTHORIZED` | 401 | JWT missing, expired, or failing signature/claim verification |
| `NOT_FOUND` | 404 | Project / application / policy / member does not exist |
| `CONFLICT` | 409 | Duplicate names, or an object still referenced and therefore undeletable |
| `INTERNAL_SERVER_ERROR` | 500 | Anything else |

## FAQ

<details>
<summary><b>A custom domain is bound but the site does not open?</b></summary>

That is expected. Access applications only cover the `*.workers.dev` hostname by default. Open the panel through the `workers.dev` hostname first, add the custom domain under the project's **Path** section, and it will work.
</details>

<details>
<summary><b>The permission check returns <code>success: false</code>?</b></summary>

JWT verification failed. Check in order:

1. Whether the JWT passed in is actually the `Cf-Access-Jwt-Assertion` header value;
2. Whether `TEAM_DOMAIN` matches the Access application that issued the JWT;
3. Whether the JWT belongs to the **caller's own** application (the audience must match `Project.aud`);
4. Whether the session has expired (default `session_duration` is 15 minutes).
</details>

<details>
<summary><b>Why can <code>init</code> only run once?</b></summary>

It creates the Access application, writes the super admin, and applies migrations. Running it again duplicates the application and re-runs the initialization writes. If you really need to start over, delete the application in the Zero Trust dashboard and clean the database first.
</details>

<details>
<summary><b>Can a user hold two roles in one project?</b></summary>

No. `ProjectsMember` carries a `unique(userEmail, projectID)` constraint, so a user keeps exactly one role per project. If you need combined permissions, merge them into that role's `permissions` payload.
</details>

<details>
<summary><b>What should go into <code>permissions</code>?</b></summary>

Anything. This panel does not interpret the format, it only passes it through. The convention is yours to define in the consuming project.
</details>

<details>
<summary><b>Can the super admin be transferred to someone else?</b></summary>

No. The super admin is written only from `SUPER_ADMIN_EMAIL` during initialization; the panel has no way to set or transfer it, and the account cannot be deleted. If you truly must change it, edit `Users.isSuperAdmin` in the database directly (not recommended, and a manual operation).
</details>

<details>
<summary><b>How do I give someone administrative access to the panel?</b></summary>

Set their role's `permissions` to `*` or `write` in the corresponding project. A super admin (`isSuperAdmin = 1`) always receives `*`.
</details>

## Development

### Local development

```bash
npm run dev                      # Astro dev server
npm run db:migrate:local         # apply migrations locally
npm run local                    # build + wrangler dev (closer to production)
```

### Code conventions

- **Components** prefer `.astro` and as little JS as possible; use native HTML elements (`details`, `dialog`, …) instead of `div` plus styles.
- **Logic** is plain JavaScript; only Astro frontmatter and `.ts` files use TypeScript.
- **Cloudflare API** calls are wrapped in `src/lib/Cloudflare/`; business code never calls the SDK directly.
- **Database access** always goes through `ExecuteQuery`.
- **Errors** are raised through `Fail` / `Unwrap` / `ErrorResponse`; do not return bare strings.
- **Styles** live in `src/styles/` and use SCSS.

### Adding a database migration

Add a numbered file under `migrations/` (for example `0002_xxx.sql`), then:

```bash
npm run db:migrate:local    # verify locally
npm run db:migrate:remote   # apply remotely
```

## Known limitations

- **No cross-system transaction**: Cloudflare API calls and D1 writes are not transactional. Flows rely on compensating actions, so failures can leave orphaned data (for example a database row whose Access application is already gone).
- **Self-lock risk**: guards against deleting the panel's own project, the last super admin, or an application's last path are not implemented yet. If the panel's Access application is deleted, it must be recreated by hand in the Zero Trust dashboard.
- **No audit log**: Access changes (who changed which app / policy / path) leave no trace.
- **Single statements**: `ExecuteQuery` runs one statement per call, so delete flows do not use D1 batch transactions yet.

See [TODO.md](TODO.md) for the detailed backlog.

## Roadmap

- [ ] **Self-lock guards** — reject deleting the panel's own project, the last super admin, or the last path of an application
- [ ] **Cross-system atomicity** — record failed compensations, idempotent retries, D1 batch transactions
- [ ] **Audit log** — record every change on the Access side
- [ ] **Data model** — indexes on `ProjectsMember`, `created_at` / `updated_at`
- [ ] **Observability** — uniform error codes (done), tighter unauthenticated responses, explicit Origin checks

## Contributing

Issues and pull requests are welcome. See [CONTRIBUTING.md](CONTRIBUTING.md) for the development setup, code conventions, and the pull request checklist.

By participating you agree to follow our [Code of Conduct](CODE_OF_CONDUCT.md).

## License

[MIT](LICENSE) © 2026 HakuRan
