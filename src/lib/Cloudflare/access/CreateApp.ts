import type { Result } from "@/types";
import { ACCOUNT_ID, client } from "../Cloudflare";

export default async function (projectName: string): Promise<Result<{id:string, aud:string}>> {
    try {
        const subDomain = await client.workers.subdomains.get({
            account_id: ACCOUNT_ID,
        });
        const result = await client.zeroTrust.access.applications.create({
            account_id: ACCOUNT_ID,
            name: projectName,
            type: "self_hosted",
            session_duration: "15m",
            eager_redirect_cookie_setting: false,
            options_preflight_bypass:true,
            domain: `${projectName}.${subDomain.subdomain}.workers.dev`,
            policies: [
                
                {
                    name: "default policy",
                    decision: "allow",
                    include: [
                        {
                            email: { email: process.env.SUPER_ADMIN_EMAIL },
                        },
                    ],
                } as any,
            ],
        });
        console.log(result);
        
        return { success: true, data: {id:result.id as string, aud:result.aud as string} };
    } catch (e) {
        console.log(e);
        const message = (e as Error).message;
        return { success: false, data: message };
    }
}
