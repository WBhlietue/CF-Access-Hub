import { env } from "cloudflare:workers";
import type { Result } from "@/types";
import FormatError from "./FormatError";

export default async function <T = any>(
    query: string,
    params: string[] = []
): Promise<Result<T>> {
    if (!env.admins) {
        return { success: false, data: "D1 database not available" };
    }
    try {
        const isSelect = /^\s*select/i.test(query);
        let q = env.admins.prepare(query);
        if (params.length > 0) {
            q = q.bind(...params);
        }
        if (isSelect) {
            const result = await q.all();
            return { success: true, data: (result.results || []) as T };
        }
        const result = await q.run();
        return { success: true, data: (result.meta?.changes ?? 0) as T };
    } catch (err: any) {
        console.log(err.message);
        return { success: false, data: FormatError(err.message) };
    }
}
