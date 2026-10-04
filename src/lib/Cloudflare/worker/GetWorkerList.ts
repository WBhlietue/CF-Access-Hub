import type { Result, Worker } from "@/types";
import { ACCOUNT_ID, client } from "../Cloudflare";

export default async function (): Promise<Result<Worker[]>> {
    try {
        const workers = [];
        for await (const worker of client.workers.beta.workers.list({
            account_id: ACCOUNT_ID,
        })) {
            workers.push(worker);
        }
        return {
            success: true,
            data: workers.map((item: any) => {
                return { id: item.name };
            }),
        };
    } catch (e) {
        const message = (e as Error).message;
        console.log(message);
        return { success: false, data: message };
    }
}
