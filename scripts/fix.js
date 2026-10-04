import { readFileSync, writeFileSync } from "node:fs";
let wranglerText = readFileSync(
    new URL("../wrangler.jsonc", import.meta.url),
    "utf8"
);

wranglerText = wranglerText.replace(
    '"migrations_dir": "../../migrations"',
    '"migrations_dir": "migrations"'
);
writeFileSync(new URL("../wrangler.jsonc", import.meta.url), wranglerText);
