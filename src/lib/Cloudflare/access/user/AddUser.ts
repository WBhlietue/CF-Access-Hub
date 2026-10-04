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
        if (currentEmails.some((i) => i.email?.email == email)) {
            return { success: true, data: null };
        }

        currentEmails.push({ email: { email } });
        await client.zeroTrust.access.applications.policies.update(
            policy.data,
            {
                app_id: appID,
                account_id: ACCOUNT_ID,
                include: currentEmails,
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
