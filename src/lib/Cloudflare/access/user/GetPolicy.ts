import type { Result } from "@/types";
import { ACCOUNT_ID, client } from "../../Cloudflare";

export default async function (appID: string): Promise<Result<string>> {
    try {
        const policy = await client.zeroTrust.access.applications.policies.list(
            appID,
            {
                account_id: ACCOUNT_ID,
            }
        );
        const policyID = policy.result?.[0]?.id;
        if (!policyID) {
            return { success: false, data: "No policy found for this app" };
        }
        return { success: true, data: policyID };
    } catch (e) {
        const message = (e as Error).message;
        console.log(message);
        return { success: false, data: message };
    }
}
