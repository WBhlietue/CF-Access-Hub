import type { Result } from "@/types";
import { ACCOUNT_ID, client } from "../../Cloudflare";
import GetPolicy from "./GetPolicy";

export default async function (
    appID: string,
    email: string
): Promise<Result<null>> {
    email = email.toLowerCase();
    try {
        const policy = await GetPolicy(appID);
        if (!policy.success) return policy;

        const includes =
            await client.zeroTrust.access.applications.policies.get(
                policy.data,
                {
                    app_id: appID,
                    account_id: ACCOUNT_ID,
                }
            );
        const currentEmails = (includes.include as any[]) ?? [];
        const rest = currentEmails.filter((i) => i.email?.email != email);
        if (rest.length == currentEmails.length) {
            return { success: false, data: "Email is not in this app policy" };
        }

        await client.zeroTrust.access.applications.policies.update(
            policy.data,
            {
                app_id: appID,
                account_id: ACCOUNT_ID,
                include: rest,
                decision: "allow",
            }
        );

        return { success: true, data: null };
    } catch (e) {
        const message = (e as Error).message;
        console.log(message);
        return { success: false, data: message };
    }
}
