import type { Result } from "@/types";
import { ACCOUNT_ID, client } from "../Cloudflare";

export default async function (appID: string): Promise<Result<null>> {
    try {
        await client.zeroTrust.access.applications.delete(appID, {
            account_id: ACCOUNT_ID,
        });
        return { success: true, data: null };
    } catch (e) {
        const message = (e as Error).message;
        console.log(message);
        return { success: false, data: message };
    }
}
