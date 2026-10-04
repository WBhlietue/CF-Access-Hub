import type { Result } from "@/types";
import GetPaths from "@/lib/Paths/GetPaths";
import { ACCOUNT_ID, client } from "../../Cloudflare";

export default async function (
    appID: string,
    current: string,
    uri: string
): Promise<Result<null>> {
    const paths = await GetPaths(appID);
    if (!paths.success) return paths;
    if (!paths.data.includes(current)) {
        return { success: false, data: "Path not found" };
    }
    if (current != uri && paths.data.includes(uri)) {
        return { success: false, data: "Path already exists" };
    }

    try {
        await client.zeroTrust.access.applications.update(appID, {
            eager_redirect_cookie_setting: false,
            options_preflight_bypass:true,
            account_id: ACCOUNT_ID,
            type: "self_hosted",
            session_duration: "15m",
            destinations: paths.data.map((i: string) => {
                return { type: "public", uri: i == current ? uri : i };
            }),
        });
        return { success: true, data: null };
    } catch (e) {
        const message = (e as Error).message;
        console.log(message);
        return { success: false, data: message };
    }
}
