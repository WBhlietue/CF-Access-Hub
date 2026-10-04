import { astro, FetchState } from "astro/fetch";
import { cf, finalize } from "@astrojs/cloudflare/fetch";
import { WorkerEntrypoint } from "cloudflare:workers";
import CheckPermission from "./lib/CheckPermission";

export class ServiceBinding extends WorkerEntrypoint {
    async GetPermissions(jwt: string, projectID: string) {
        return await CheckPermission(jwt, projectID);
    }
}

export default {
    async fetch(request: Request, env: Env, context: ExecutionContext) {
        const state = new FetchState(request);

        const asset = await cf(state, env, context);
        if (asset) return asset;

        return finalize(state, await astro(state));
    },
};
