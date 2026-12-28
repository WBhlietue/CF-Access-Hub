import { env } from "cloudflare:workers";
import { drizzle } from "drizzle-orm/d1";
import type { Result } from "@/types";
import FormatError from "./FormatError";
import * as schema from "./Schema";

export default async function (fn): Promise<Result> {
    if (!env.admins) {
        return { success: false, data: "D1 database not available" };
    }
    try {
        const db = drizzle(env.admins, { schema });
        return { success: true, data: await fn(db) };
    } catch (err) {
        const message = err?.cause?.message ?? err?.message ?? String(err);
        console.log(message);
        return { success: false, data: FormatError(message) };
    }
}
