import type { Result } from "@/types";
import GetPaths from "@/lib/Paths/GetPaths";
import { ACCOUNT_ID, client } from "../../Cloudflare";

export default async function (
    appID: string,
    path: string
): Promise<Result<null>> {
    const current = await GetPaths(appID);
    if (!current.success) return current;
    if (!current.data.includes(path)) {
        return { success: false, data: "Path not found" };
    }
    if (current.data.length <= 1) {
        return {
            success: false,
            data: "The last protected path cannot be removed",
        };
    }

    try {
        await client.zeroTrust.access.applications.update(appID, {
            eager_redirect_cookie_setting: false,
            options_preflight_bypass:true,
            account_id: ACCOUNT_ID,
            type: "self_hosted",
            session_duration: "15m",
            destinations: current.data
                .filter((i: string) => i != path)
                .map((i: string) => {
                    return { type: "public", uri: i };
                }),
        });
        return { success: true, data: null };
    } catch (e) {
        const message = (e as Error).message;
        console.log(message);
        return { success: false, data: message };
    }
}
