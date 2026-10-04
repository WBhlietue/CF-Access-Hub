import type { Result } from "@/types";
import { ACCOUNT_ID, client } from "../Cloudflare";

export default async function (appID: string): Promise<Result<any>> {
    try {
        const res = await client.zeroTrust.access.applications.get(appID, {
            account_id: ACCOUNT_ID,
        });
        return { success: true, data: res };
    } catch (e) {
        const message = (e as Error).message;
        console.log(message);
        return { success: false, data: message };
    }
}
