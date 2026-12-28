# CF Access Hub Manager

Cloudflare Access apps, policies, and team roles in one small panel.

[English](README.md) | [中文](README.zh-CN.md)

[![License](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![Cloudflare Workers](https://img.shields.io/badge/Cloudflare-Workers-F38020?logo=cloudflare&logoColor=white)](https://workers.cloudflare.com/)
[![Astro](https://img.shields.io/badge/Astro-7-BC52EE?logo=astro&logoColor=white)](https://astro.build/)
[![D1](https://img.shields.io/badge/Database-Cloudflare%20D1-F38020?logo=cloudflare&logoColor=white)](https://developers.cloudflare.com/d1/)
[![Node](https://img.shields.io/badge/node-%3E%3D22.12.0-339933?logo=node.js&logoColor=white)](package.json)

CF Access Hub Manager is a self-hosted admin panel for teams running internal tools on Cloudflare Workers. It creates and updates Access applications, policies, protected paths, and email allow-lists through the Cloudflare API. Project roles and memberships live in D1, and other Workers can ask the panel what a signed-in user is allowed to do through a Service Binding.

The panel is protected by an Access application too. It manages itself.

## What it does

- Creates an Access application and a default policy when you connect a project.
- Keeps protected paths and the Access allow-list in sync with project members.
- Stores users, projects, roles, and memberships in Cloudflare D1.
- Answers `GetPermissions(jwt, projectID)` for other Workers over a Service Binding.

## How it works

```text
browser ──▶ Cloudflare Access ──▶ business Worker ──▶ Service Binding ──▶ this panel
                                                                         ├─ Cloudflare API
                                                                         └─ D1
```

Access data stays on Cloudflare. The panel reads and writes it live and keeps no local copy. Project roles and memberships are stored in D1. The two sides are linked by `Project.appID` and `Project.aud`.

## Quick start

**Requirements**

- Node.js >= 22.12.0
- A Cloudflare account with Zero Trust enabled
- An API token with edit access to Workers and Access (Apps and Policies)

**1. Install**

```bash
git clone <your-repo-url>
cd cfaccess
npm install
```

**2. Configure**

```bash
cp .env.example .env
```

Fill in `.env` (see [Environment variables](#environment-variables)).

**3. Prepare Cloudflare**

Create the D1 database once if it does not exist:

```bash
npm run db
```

Then put the returned `database_id` into `wrangler.jsonc` under `d1_databases[0]`.

Make sure the Worker name and the panel's own project ID match:

```jsonc
{
  "name": "cf-access-hub-manager",
  "vars": {
    "PROJECT_ID": "cf-access-hub-manager"
  }
}
```

**4. Initialize once**

```bash
npm run init
```

This deploys the Worker, applies remote migrations, creates the panel's Access application, and writes the super admin. Run it once only.

> `SUPER_ADMIN_EMAIL` becomes the only super admin. It cannot be transferred or added from the panel later, so check it before running `init`.

**5. Deploy changes**

```bash
npm run deploy
```

**Custom domain:** Access only covers the `*.workers.dev` hostname at first. Open the panel through the `workers.dev` URL, add the custom domain under the project's **Paths** page, then use it.

## Environment variables

`.env` (see [.env.example](.env.example)):

| Variable | Required | Description |
| --- | --- | --- |
| `ACCOUNT_ID` | Yes | Cloudflare account ID |
| `API_TOKEN` | Yes | API token with Workers and Access apps/policies edit access |
| `SUPER_ADMIN_EMAIL` | Yes | Super admin email, written during `init` and added to the panel's Access policy. Cannot be transferred later |
| `SUPER_ADMIN_NAME` | Yes | Super admin display name |
| `TEAM_DOMAIN` | Yes | Zero Trust team domain, hostname only (for example `team.cloudflareaccess.com`) |

`npm run deploy` passes these through `wrangler deploy --secrets-file .env`, so they do not need to be stored in `wrangler.jsonc`.

## Commands

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the Astro dev server |
| `npm run build` | Build into `dist/` |
| `npm run local` | Build and run with `wrangler dev` |
| `npm run deploy` | Build and deploy to Cloudflare |
| `npm run init` | One-shot setup: deploy, fix migration config, migrate remote D1, create the panel app and super admin |
| `npm run db` | Create the D1 database named `admins` |
| `npm run db:migrate:local` | Apply migrations locally |
| `npm run db:migrate:remote` | Apply migrations remotely |
| `npm run generate-types` | Regenerate Worker environment types |

## Using the permission API

Add a Service Binding in the caller's `wrangler.jsonc`:

```jsonc
{
  "services": [
    {
      "binding": "ACCESS",
      "service": "cf-access-hub-manager",
      "entrypoint": "ServiceBinding"
    }
  ]
}
```

Then call it from the protected Worker:

```js
import { env } from "cloudflare:workers";

const jwt = request.headers.get("Cf-Access-Jwt-Assertion") ?? "";
const result = await env.ACCESS.GetPermissions(jwt, "my-protected-worker");

if (!result.success) {
  return new Response("Unauthorized", { status: 401 });
}

const { roleName, permission, username, email } = result.data;
```

Success:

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

Failure:

```json
{ "success": false, "data": "nopermission" }
```

`permission` is whatever your project decides to store: `vid:write`, `001001`, `rwx--`, or anything else. The panel only passes it through. Write actions in the panel itself require `*` or `write`. A super admin always receives `roleName: "Super Admin"` and `permission: "*"`.

## Data model

The full schema is in [`migrations/0001_tables.sql`](migrations/0001_tables.sql).

| Table | Stores | Notes |
| --- | --- | --- |
| `Users` | Name, email, super admin flag | Email is the primary key |
| `Project` | Project ID, name, description, `appID`, `aud` | `appID` and `aud` point to the Access application |
| `ProjectRoles` | Role name and permission payload | Scoped to one project |
| `ProjectsMember` | User, role, project | One role per user per project |

## Development

```bash
npm run dev                 # Astro dev server
npm run db:migrate:local    # apply local migrations
npm run local               # build + wrangler dev
```

A few conventions:

- Prefer `.astro` components and native HTML (`dialog`, `details`, `commandfor`) over custom JS widgets.
- Only Astro frontmatter and `.ts` files use TypeScript; business logic is plain JavaScript.
- Cloudflare API calls stay in `src/lib/Cloudflare/`; database access goes through `ExecuteQuery`.

See [CONTRIBUTING.md](CONTRIBUTING.md) for the full guide.

## Known limitations

- Cloudflare API calls and D1 writes are not transactional. Failed flows use compensating actions and can leave partial data.
- Deleting the panel's own project, the last super admin, or an application's last path is not guarded yet.
- There is no audit log for Access changes.
- `ExecuteQuery` runs one statement per call, so delete flows do not use D1 batch transactions yet.

## Contributing

Issues and pull requests are welcome. Read [CONTRIBUTING.md](CONTRIBUTING.md) first, and follow the [Code of Conduct](CODE_OF_CONDUCT.md).

## License

[MIT](LICENSE) © 2026 HakuRan
