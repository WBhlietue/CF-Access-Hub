import type { Result } from "@/types";
import GetApp from "../Cloudflare/access/GetApp";

export default async function (appID: string): Promise<Result<string[]>> {
    const app = await GetApp(appID);
    if (!app.success) return app;

    const destinations = app.data?.destinations ?? [];
    return { success: true, data: destinations.map((i: any) => i.uri) };
}
