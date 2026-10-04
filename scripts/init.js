import { configDotenv } from "dotenv";
import { execSync } from "node:child_process";
import { readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

configDotenv();

const { default: CreateApp } = await import(
    "../src/lib/Cloudflare/access/CreateApp.ts"
);



const email = process.env.SUPER_ADMIN_EMAIL;
const name = process.env.SUPER_ADMIN_NAME;
const projectID = readFileSync(
    new URL("../wrangler.jsonc", import.meta.url),
    "utf8"
).match(/"name"\s*:\s*"([^"]+)"/)[1];
const scope = process.argv.includes("--local") ? "--local" : "--remote";

if (!email || !name) {
    console.error("SUPER_ADMIN_EMAIL and SUPER_ADMIN_NAME are required");
    process.exit(1);
}

const quote = (value) => `'${String(value).replace(/'/g, "''")}'`;

const app = await CreateApp(projectID);
if (!app.success) {
    console.error(app.data);
    process.exit(1);
}

const file = join(tmpdir(), "cfaccess-init.sql");
writeFileSync(
    file,
    `insert into Users (name, email, isSuperAdmin)
values (${quote(name)}, ${quote(email.toLowerCase())}, 1)
on conflict(email) do update set name = excluded.name, isSuperAdmin = 1;

insert into Project (projectID, name, description, appID, aud)
values (${quote(projectID)}, ${quote(projectID)}, ${quote(projectID)}, ${quote(app.data.id)}, ${quote(app.data.aud)})
on conflict(projectID) do update set appID = excluded.appID;
`
);

try {
    execSync(`npx wrangler d1 execute admins ${scope} --file="${file}"`, {
        stdio: "inherit",
    });
} finally {
    rmSync(file, { force: true });
}

console.log(`Initialized super admin ${email} and application ${projectID}`);
