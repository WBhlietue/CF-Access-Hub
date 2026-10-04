import type { Result } from "@/types";
import { ACCOUNT_ID, client } from "../Cloudflare";

export default async function (
    workerName: string
): Promise<Result<string[]>> {
    try {
        const domains = await client.workers.domains.list({
            account_id: ACCOUNT_ID,
            service: workerName,
        });
        const subDomain = await client.workers.subdomains.get({
            account_id: ACCOUNT_ID,
        });
        const list = domains.result.map((i) => i.hostname);
        const defaultDomain = `${workerName}.${subDomain.subdomain}.workers.dev`;
        return { success: true, data: [defaultDomain, ...list] };
    } catch (e) {
        const message = (e as Error).message;
        console.log(message);
        return { success: false, data: message };
    }
}
